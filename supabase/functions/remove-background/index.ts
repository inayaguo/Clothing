import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type ClothingItemRow = {
  id: string;
  user_id: string;
  image_url: string;
  original_image_url: string | null;
  storage_path: string | null;
};

const jsonResponse = (body: Record<string, unknown>, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const photoRoomApiKey = Deno.env.get('PHOTOROOM_API_KEY');

  if (!supabaseUrl || !serviceRoleKey || !photoRoomApiKey) {
    return jsonResponse({ error: 'Missing Supabase or PhotoRoom environment variables' }, 500);
  }

  const authHeader = req.headers.get('Authorization') || '';
  const token = authHeader.replace('Bearer ', '');
  if (!token) {
    return jsonResponse({ error: 'Missing authorization token' }, 401);
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey);
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser(token);

  if (userError || !user) {
    return jsonResponse({ error: 'Unauthorized' }, 401);
  }

  const { itemId } = await req.json().catch(() => ({ itemId: null }));
  if (!itemId || typeof itemId !== 'string') {
    return jsonResponse({ error: 'Missing itemId' }, 400);
  }

  let item: ClothingItemRow | null = null;

  try {
    const { data: clothingItem, error: itemError } = await supabase
      .from('clothing_items')
      .select('id,user_id,image_url,original_image_url,storage_path')
      .eq('id', itemId)
      .eq('user_id', user.id)
      .single();

    if (itemError || !clothingItem) {
      return jsonResponse({ error: 'Clothing item not found' }, 404);
    }

    item = clothingItem;

    await supabase
      .from('clothing_items')
      .update({ processing_status: 'processing', processing_error: null })
      .eq('id', item.id)
      .eq('user_id', user.id);

    let sourceBlob: Blob;
    if (item.storage_path) {
      const { data: storedFile, error: downloadError } = await supabase.storage
        .from('clothing-images')
        .download(item.storage_path);

      if (downloadError || !storedFile) {
        throw new Error(downloadError?.message || 'Failed to download original image');
      }
      sourceBlob = storedFile;
    } else {
      const imageResponse = await fetch(item.original_image_url || item.image_url);
      if (!imageResponse.ok) {
        throw new Error('Failed to fetch original image URL');
      }
      sourceBlob = await imageResponse.blob();
    }

    const formData = new FormData();
    formData.append('image_file', sourceBlob, `${item.id}.png`);

    const photoRoomResponse = await fetch('https://sdk.photoroom.com/v1/segment', {
      method: 'POST',
      headers: {
        'x-api-key': photoRoomApiKey,
      },
      body: formData,
    });

    if (!photoRoomResponse.ok) {
      const errorText = await photoRoomResponse.text();
      throw new Error(errorText || `PhotoRoom API failed with ${photoRoomResponse.status}`);
    }

    const processedBlob = await photoRoomResponse.blob();
    const processedPath = `${user.id}/processed/${item.id}.png`;

    const { error: uploadError } = await supabase.storage
      .from('clothing-images')
      .upload(processedPath, processedBlob, {
        contentType: 'image/png',
        upsert: true,
      });

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from('clothing-images')
      .getPublicUrl(processedPath);

    const { data: updatedItem, error: updateError } = await supabase
      .from('clothing_items')
      .update({
        image_url: publicUrlData.publicUrl,
        processed_image_url: publicUrlData.publicUrl,
        processed_storage_path: processedPath,
        is_background_removed: true,
        processing_status: 'completed',
        processing_error: null,
      })
      .eq('id', item.id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (updateError) throw updateError;

    return jsonResponse({ item: updatedItem });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Background removal failed';

    if (item) {
      await supabase
        .from('clothing_items')
        .update({
          processing_status: 'failed',
          processing_error: message,
          is_background_removed: false,
        })
        .eq('id', item.id)
        .eq('user_id', user.id);
    }

    return jsonResponse({ error: message }, 500);
  }
});
