var KEY = "photobooth_independent_request_v1";
var RESET_MS = 120000;

var MULTI = {
  my_4o_01: 4,
  my_campha_02: 4,
  my_hk_02: 4,
  pb_khung3_christmas1: 3,
  pb_khung3_christmas2: 3,
  pb_khung3_christmas3: 3,
  pb_khung3_da_bao: 3,
  pb_khung3_daily_us: 3,
  pb_khung3_google: 3,
  pb_khung3_hoi_ban_than: 4,
  pb_khung4_cham_bi: 4,
  pb_khung4_cham_bi_den: 4,
  pb_khung4_denim_ripped_2x2: 4,
  pb_khung4_film: 4,
  pb_khung4_foto_lush: 4,
  pb_khung4_happy_birthday: 4,
  pb_khung4_happy_snap: 4,
  pb_khung4_koala_may_xanh: 4,
  pb_khung4_kuromi_no_tim: 4,
  pb_khung4_likeble: 4,
  pb_khung4_shin1: 4,
  pb_khung4_shin2: 4,
  pb_khung4_shin3: 4,
  pb_khung4_sky_diary: 4,
  pb_khung4_smile: 4,
  pb_khung4_so_cool: 4
};

function safeParse(value) {
  try { return typeof value === "string" ? JSON.parse(value || "{}") : (value || {}); }
  catch (e) { return {}; }
}

function b64url(raw) {
  var c = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  var bytes = unescape(encodeURIComponent(raw));
  var out = "";
  for (var i = 0; i < bytes.length; i += 3) {
    var n = (bytes.charCodeAt(i) << 16) |
      ((bytes.charCodeAt(i + 1) || 0) << 8) |
      (bytes.charCodeAt(i + 2) || 0);
    out += c[(n >> 18) & 63];
    out += c[(n >> 12) & 63];
    if (i + 1 < bytes.length) out += c[(n >> 6) & 63];
    if (i + 2 < bytes.length) out += c[n & 63];
  }
  return out;
}

function requiredPhotos(id) {
  if (MULTI[id]) return MULTI[id];
  if (/^pb_khung4_/.test(id)) return 4;
  if (/^pb_khung3_/.test(id)) return 3;
  return 1;
}

function hex(n) {
  var s = "";
  while (s.length < n) s += Math.floor(Math.random() * 16).toString(16);
  return s;
}

if (typeof $response === "undefined") {
  var body = safeParse($request.body);
  var data = body.data || body;
  var id = String(data.filter_id || data.filterId || "");
  var image = String(data.image_url || data.imageUrl || "");
  var stored = null;

  if (id && image) {
    var count = requiredPhotos(id);
    var old = null;

    try { old = safeParse($persistentStore.read(KEY)); } catch (e) { old = null; }

    var images;
    if (count > 1 && old && old.id === id && old.images && old.images.length < count && Date.now() - old.time < RESET_MS) {
      images = old.images.concat([image]);
    } else {
      images = [image];
    }

    stored = { time: Date.now(), id: id, images: images };
    try { $persistentStore.write(JSON.stringify(stored), KEY); } catch (e) {}
  }

  $done({});
} else {
  var saved = null;
  try { saved = safeParse($persistentStore.read(KEY)); } catch (e) { saved = null; }

  if (!saved || !saved.images || !saved.id || Date.now() - saved.time > RESET_MS) {
    $done({});
  } else {
    var count = requiredPhotos(saved.id);
    if (saved.images.length < count) {
      $done({});
    } else {
      try { $persistentStore.write("", KEY); } catch (e) {}

      var k = b64url(JSON.stringify({ u: saved.images, f: saved.id }));
      var name = "pb_" + Math.floor(Date.now() / 1000) + "_" + hex(16) + ".jpg";
      var url = "https://api.locketcamera.com/media/" + name + "?k=" + k;
      var data = { outputUrl: url, output_url: url, url: url };
      var result = {
        result: {
          status: 200,
          data: data,
          outputUrl: url,
          output_url: url,
          url: url
        }
      };

      $done({ body: JSON.stringify(result) });
    }
  }
}
