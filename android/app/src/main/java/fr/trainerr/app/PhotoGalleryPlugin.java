package fr.trainerr.app;

import android.content.ContentResolver;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.ArrayList;
import java.util.List;

/**
 * Takes away the copies of body photos that older versions put in the phone's
 * Photos app ("Pictures/Trainerr" album, option removed in December 2026: a
 * backup app such as Google Photos could send them online). The photos
 * themselves stay in the app's database, in its internal storage.
 *
 * Android 10 (API 29) and later only: there, an app may delete the media files
 * it added itself without any permission
 * (developer.android.com/training/data-storage/shared/media, "Access your own
 * media files"). The option never existed before Android 10.
 */
@CapacitorPlugin(name = "PhotoGallery")
public class PhotoGalleryPlugin extends Plugin {

    private static final String FOLDER = "Pictures/Trainerr/";

    /** Removes every copy the app put in the album; answers how many could not be removed. */
    @PluginMethod
    public void removeAll(PluginCall call) {
        JSObject result = new JSObject();
        int left = 0;
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            ContentResolver resolver = getContext().getContentResolver();
            for (Uri uri : copies(resolver)) {
                try {
                    resolver.delete(uri, null, null);
                } catch (SecurityException e) {
                    // A copy made before the app was reinstalled is no longer the app's own:
                    // Android would ask the user first. It stays; the user can delete it in Photos.
                    left++;
                }
            }
        }
        result.put("left", left);
        call.resolve(result);
    }

    private static Uri collection() {
        return MediaStore.Images.Media.getContentUri(MediaStore.VOLUME_EXTERNAL_PRIMARY);
    }

    /** The app's copies in the album. Without a storage permission, MediaStore only lists the app's own files. */
    private static List<Uri> copies(ContentResolver resolver) {
        List<Uri> found = new ArrayList<>();
        String where = MediaStore.Images.Media.RELATIVE_PATH + " = ?";
        String[] columns = { MediaStore.Images.Media._ID };
        try (Cursor cursor = resolver.query(collection(), columns, where, new String[] { FOLDER }, null)) {
            if (cursor == null) return found;
            int idColumn = cursor.getColumnIndexOrThrow(MediaStore.Images.Media._ID);
            while (cursor.moveToNext()) {
                found.add(Uri.withAppendedPath(collection(), String.valueOf(cursor.getLong(idColumn))));
            }
        }
        return found;
    }
}
