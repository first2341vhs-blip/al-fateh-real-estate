import { anonSupabase, isSupabaseConfigured, PROPERTY_MEDIA_BUCKET, supabase } from '../lib/supabase';
import type {
  AdminNotification,
  AdminRecord,
  MediaType,
  Property,
  PropertyMedia,
  ViewingRequest,
  ViewingStatus,
} from '../types/database';

export interface AuthResult {
  admin: AdminRecord | null;
  error?: string;
}

function extractStoragePathFromPublicUrl(fileUrl: string): string | null {
  const marker = `/storage/v1/object/public/${PROPERTY_MEDIA_BUCKET}/`;
  const idx = fileUrl.indexOf(marker);
  if (idx === -1) return null;
  const rawPath = fileUrl.slice(idx + marker.length).split('?')[0];
  return decodeURIComponent(rawPath);
}

function sortPropertyMedia(media?: PropertyMedia[]): PropertyMedia[] {
  if (!media) return [];
  return [...media].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0));
}

function mapPropertyRow(row: Record<string, unknown>): Property {
  const media = sortPropertyMedia(row.media as PropertyMedia[] | undefined);
  return {
    ...(row as unknown as Property),
    area: Number(row.area ?? row.area_sqm ?? 0),
    city: (row.city ?? null) as string | null,
    address: (row.address ?? row.location_address ?? null) as string | null,
    featured: Boolean(row.featured ?? row.is_featured ?? false),
    status: (row.status ?? 'published') as Property['status'],
    created_by: (row.created_by ?? null) as string | null,
    media,
  };
}

async function requireAuthorizedAdmin(): Promise<string> {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('قاعدة بيانات Supabase غير مربوطة.');
  }

  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();

  if (sessionError || !session?.user) {
    throw new Error('يجب تسجيل الدخول بحساب مدير مصرح له لتنفيذ هذا الإجراء.');
  }

  const { data: adminRow, error: adminErr } = await supabase
    .from('admins')
    .select('id')
    .eq('id', session.user.id)
    .maybeSingle();

  if (adminErr) {
    throw new Error(`تعذر التحقق من صلاحية المدير (${adminErr.message}).`);
  }

  if (!adminRow) {
    throw new Error('هذا الحساب غير مصرح له بإدارة العقارات.');
  }

  return session.user.id;
}

export const realEstateService = {
  isLiveSupabase(): boolean {
    return isSupabaseConfigured && supabase !== null;
  },

  async getPublishedProperties(): Promise<Property[]> {
    if (!supabase || !isSupabaseConfigured) {
      return [];
    }

    const { data, error } = await supabase
      .from('properties')
      .select('*, media:property_media(*)')
      .or('status.is.null,status.not.in.(hidden,draft,archived,unpublished)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data ?? []) as Array<Record<string, unknown>>).map(mapPropertyRow);
  },

  async getAllPropertiesAdmin(): Promise<Property[]> {
    if (!supabase || !isSupabaseConfigured) {
      return [];
    }

    const { data, error } = await supabase
      .from('properties')
      .select('*, media:property_media(*)')
      .order('created_at', { ascending: false });

    if (error) throw error;
    return ((data ?? []) as Array<Record<string, unknown>>).map(mapPropertyRow);
  },

  async saveProperty(
    payload: Omit<Property, 'id' | 'created_at' | 'updated_at'> & { id?: string }
  ): Promise<Property> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة في ملف البيئة (.env).');
    }

    const adminUserId = await requireAuthorizedAdmin();
    const now = new Date().toISOString();

    const dbColumns = {
      title: payload.title,
      description: payload.description ?? null,
      property_type: payload.property_type,
      listing_type: payload.listing_type,
      price: payload.price,
      area: payload.area,
      bedrooms: payload.bedrooms,
      bathrooms: payload.bathrooms,
      district: payload.district,
      city: payload.city ?? null,
      address: payload.address ?? null,
      status: payload.status,
      featured: payload.featured,
    };

    if (payload.id) {
      const { data, error } = await supabase
        .from('properties')
        .update({ ...dbColumns, updated_at: now })
        .eq('id', payload.id)
        .select('*, media:property_media(*)')
        .single();
      if (error) throw error;
      return mapPropertyRow(data as Record<string, unknown>);
    }

    const { data, error } = await supabase
      .from('properties')
      .insert({
        ...dbColumns,
        created_by: payload.created_by ?? adminUserId,
        created_at: now,
        updated_at: now,
      })
      .select('*, media:property_media(*)')
      .single();
    if (error) throw error;
    return mapPropertyRow(data as Record<string, unknown>);
  },

  async togglePublishProperty(id: string, isPublished: boolean): Promise<void> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    const { error } = await supabase
      .from('properties')
      .update({
        status: isPublished ? 'published' : 'hidden',
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);
    if (error) throw error;
  },

  async deleteProperty(id: string): Promise<void> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    // 1) Collect all media file URLs from property_media and files inside folder `${id}/`
    const { data: mediaRows, error: mediaFetchError } = await supabase
      .from('property_media')
      .select('id, file_url')
      .eq('property_id', id);

    if (mediaFetchError) throw mediaFetchError;

    const pathsToRemove = new Set<string>();
    for (const row of mediaRows ?? []) {
      if (row.file_url) {
        const extracted = extractStoragePathFromPublicUrl(row.file_url);
        if (extracted) pathsToRemove.add(extracted);
      }
    }

    const { data: storageObjects } = await supabase.storage
      .from(PROPERTY_MEDIA_BUCKET)
      .list(id, { limit: 100 });

    for (const obj of storageObjects ?? []) {
      if (obj.name && obj.name !== '.emptyFolderPlaceholder') {
        pathsToRemove.add(`${id}/${obj.name}`);
      }
    }

    // 2) Delete files from Supabase Storage first
    if (pathsToRemove.size > 0) {
      const { error: storageRemoveError } = await supabase.storage
        .from(PROPERTY_MEDIA_BUCKET)
        .remove(Array.from(pathsToRemove));
      if (storageRemoveError) throw storageRemoveError;
    }

    // 3) Delete property_media rows explicitly to guarantee zero orphan records
    if ((mediaRows ?? []).length > 0) {
      const { error: mediaDeleteError } = await supabase
        .from('property_media')
        .delete()
        .eq('property_id', id);
      if (mediaDeleteError) throw mediaDeleteError;
    }

    // 4) Delete the property row itself
    const { error } = await supabase.from('properties').delete().eq('id', id);
    if (error) throw error;
  },

  async uploadPropertyMedia(
    propertyId: string,
    file: File,
    mediaType: MediaType,
    displayOrder = 1
  ): Promise<PropertyMedia> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('مساحة تخزين Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    const cleanName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${propertyId}/${Date.now()}_${cleanName}`;
    const { error: uploadError } = await supabase.storage
      .from(PROPERTY_MEDIA_BUCKET)
      .upload(storagePath, file, { upsert: false });

    if (uploadError) throw uploadError;

    const {
      data: { publicUrl },
    } = supabase.storage.from(PROPERTY_MEDIA_BUCKET).getPublicUrl(storagePath);

    const { data, error } = await supabase
      .from('property_media')
      .insert({
        property_id: propertyId,
        media_type: mediaType,
        file_url: publicUrl,
        display_order: displayOrder,
      })
      .select()
      .single();

    if (error) {
      await supabase.storage.from(PROPERTY_MEDIA_BUCKET).remove([storagePath]);
      throw error;
    }
    return data as PropertyMedia;
  },

  async removePropertyMedia(
    _propertyId: string,
    mediaId: string,
    fileUrl?: string
  ): Promise<void> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    if (fileUrl) {
      const storagePath = extractStoragePathFromPublicUrl(fileUrl);
      if (storagePath) {
        const { error: storageRemoveError } = await supabase.storage
          .from(PROPERTY_MEDIA_BUCKET)
          .remove([storagePath]);
        if (storageRemoveError) throw storageRemoveError;
      }
    }

    const { error } = await supabase.from('property_media').delete().eq('id', mediaId);
    if (error) throw error;
  },

  async setPrimaryMedia(propertyId: string, mediaId: string): Promise<void> {
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    // Fetch existing media items and place selected item at display_order = 0
    const { data: items, error: fetchError } = await client
      .from('property_media')
      .select('id, display_order')
      .eq('property_id', propertyId)
      .order('display_order', { ascending: true });

    if (fetchError) throw fetchError;

    const ordered = [
      ...(items ?? []).filter((m) => m.id === mediaId),
      ...(items ?? []).filter((m) => m.id !== mediaId),
    ];

    await Promise.all(
      ordered.map((item, idx) =>
        client
          .from('property_media')
          .update({ display_order: idx })
          .eq('id', item.id)
      )
    );
  },

  async submitViewingRequest(input: {
    property_id: string;
    property_title: string;
    customer_name: string;
    customer_phone: string;
    preferred_date: string;
    preferred_time: string;
    notes: string;
  }): Promise<ViewingRequest> {
    const publicClient = anonSupabase ?? supabase;
    if (!publicClient || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة بعد.');
    }

    // Important: Do NOT chain .select() here because visitors (anon) only have INSERT
    // permission on viewing_requests and never have SELECT permission.
    // Using the stateless anon client guarantees this works even if an admin session is active in the browser.
    const { error } = await publicClient.from('viewing_requests').insert({
      property_id: input.property_id,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      preferred_date: input.preferred_date,
      preferred_time: input.preferred_time,
      notes: input.notes || null,
      status: 'pending',
    });

    if (error) throw error;

    return {
      id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
      property_id: input.property_id,
      property_title: input.property_title,
      customer_name: input.customer_name,
      customer_phone: input.customer_phone,
      preferred_date: input.preferred_date,
      preferred_time: input.preferred_time,
      notes: input.notes || null,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
  },

  async getViewingRequests(): Promise<ViewingRequest[]> {
    if (!supabase || !isSupabaseConfigured) {
      return [];
    }

    await requireAuthorizedAdmin();

    let rows: Array<Record<string, unknown>> = [];

    const joined = await supabase
      .from('viewing_requests')
      .select('*, property:properties(title)')
      .order('created_at', { ascending: false });

    if (!joined.error) {
      rows = (joined.data ?? []) as Array<Record<string, unknown>>;
    } else {
      // Fallback to direct select without nested join in case FK relationship isn't exposed in schema cache
      const plain = await supabase
        .from('viewing_requests')
        .select('*')
        .order('created_at', { ascending: false });
      if (plain.error) throw plain.error;
      rows = (plain.data ?? []) as Array<Record<string, unknown>>;
    }

    // Fill missing property titles if needed
    const missingPropIds = Array.from(
      new Set(
        rows
          .filter((r) => !(r.property as { title?: string } | null)?.title && r.property_id)
          .map((r) => String(r.property_id))
      )
    );

    const titleMap = new Map<string, string>();
    if (missingPropIds.length > 0) {
      const { data: propsData } = await supabase
        .from('properties')
        .select('id, title')
        .in('id', missingPropIds);
      for (const p of propsData ?? []) {
        titleMap.set(String(p.id), String(p.title ?? ''));
      }
    }

    return rows.map((row) => {
      const propId = String(row.property_id ?? '');
      const rawStatus = String(row.status || 'pending').toLowerCase().trim();
      const normalizedStatus = (
        rawStatus === 'new' || !rawStatus ? 'pending' : rawStatus
      ) as ViewingStatus;

      return {
        ...(row as unknown as ViewingRequest),
        customer_name: String(row.customer_name ?? ''),
        customer_phone: String(row.customer_phone ?? ''),
        preferred_date: String(row.preferred_date ?? ''),
        preferred_time: String(row.preferred_time ?? ''),
        notes: (row.notes ?? null) as string | null,
        status: normalizedStatus,
        created_at: String(row.created_at ?? ''),
        property_title:
          (row.property as { title?: string } | null)?.title ??
          titleMap.get(propId) ??
          (row.property_title as string | undefined),
      };
    });
  },

  async updateViewingStatus(id: string, status: ViewingStatus): Promise<void> {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error('قاعدة بيانات Supabase غير مربوطة.');
    }

    await requireAuthorizedAdmin();

    const { error } = await supabase
      .from('viewing_requests')
      .update({ status })
      .eq('id', id);
    if (error) throw error;
  },

  async getNotifications(adminId?: string): Promise<AdminNotification[]> {
    if (!supabase || !isSupabaseConfigured) {
      return [];
    }

    const authorizedAdminId = await requireAuthorizedAdmin();
    const targetAdminId = adminId || authorizedAdminId;

    const { data, error } = await supabase
      .from('notifications')
      .select('id, admin_id, title, message, request_id, is_read, created_at')
      .or(`admin_id.eq.${targetAdminId},admin_id.is.null`)
      .order('created_at', { ascending: false });

    if (error) throw error;
    return (data ?? []) as AdminNotification[];
  },

  async markNotificationRead(id: string): Promise<void> {
    if (!supabase || !isSupabaseConfigured) return;

    await requireAuthorizedAdmin();

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('id', id);
    if (error) throw error;
  },

  async markAllNotificationsRead(adminId?: string): Promise<void> {
    if (!supabase || !isSupabaseConfigured) return;

    const authorizedAdminId = await requireAuthorizedAdmin();
    const targetAdminId = adminId || authorizedAdminId;

    const { error } = await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('is_read', false)
      .or(`admin_id.eq.${targetAdminId},admin_id.is.null`);

    if (error) throw error;
  },

  async getAuthorizedAdmins(): Promise<AdminRecord[]> {
    if (!supabase || !isSupabaseConfigured) {
      return [];
    }

    const { data, error } = await supabase
      .from('admins')
      .select('id, full_name, created_at')
      .order('created_at', { ascending: true });

    if (error) throw error;
    return (data ?? []) as AdminRecord[];
  },

  async signInAdmin(email: string, password: string): Promise<AuthResult> {
    if (!supabase || !isSupabaseConfigured) {
      return {
        admin: null,
        error: 'لم يتم ربط قاعدة بيانات Supabase بعد. يرجى إضافة VITE_SUPABASE_URL و VITE_SUPABASE_ANON_KEY.',
      };
    }

    const normalizedEmail = email.trim().toLowerCase();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (error || !data.user) {
      return { admin: null, error: 'بيانات الدخول غير صحيحة أو الحساب غير مفعل.' };
    }

    const { data: adminRow, error: adminErr } = await supabase
      .from('admins')
      .select('id, full_name, created_at')
      .eq('id', data.user.id)
      .maybeSingle();

    if (adminErr) {
      await supabase.auth.signOut();
      return {
        admin: null,
        error: `تعذر التحقق من صلاحية المدير في جدول admins (${adminErr.message}).`,
      };
    }

    if (!adminRow) {
      await supabase.auth.signOut();
      return { admin: null, error: 'هذا الحساب غير مصرح له بالوصول إلى لوحة الإدارة.' };
    }

    return {
      admin: {
        ...(adminRow as AdminRecord),
        email: data.user.email ?? undefined,
      },
    };
  },

  async getCurrentAdminSession(): Promise<AdminRecord | null> {
    if (!supabase || !isSupabaseConfigured) {
      return null;
    }

    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.user) return null;

    const { data: adminRow } = await supabase
      .from('admins')
      .select('id, full_name, created_at')
      .eq('id', session.user.id)
      .maybeSingle();

    if (!adminRow) return null;

    return {
      ...(adminRow as AdminRecord),
      email: session.user.email ?? undefined,
    };
  },

  async signOutAdmin(): Promise<void> {
    if (!supabase || !isSupabaseConfigured) return;
    await supabase.auth.signOut();
  },

  subscribeToAdminUpdates(adminId: string, onUpdate: () => void): () => void {
    const client = supabase;
    if (!client || !isSupabaseConfigured) {
      return () => {};
    }

    const channel = client
      .channel('alfateh-admin-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notifications',
          filter: `admin_id=eq.${adminId}`,
        },
        () => onUpdate()
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'viewing_requests' },
        () => onUpdate()
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  },
};
