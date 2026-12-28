package com.dominio.mundial;

import android.content.ContentProvider;
import android.content.ContentValues;
import android.database.Cursor;
import android.database.MatrixCursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.OpenableColumns;
import java.io.File;
import java.io.FileNotFoundException;

/** Presta solo el instalador del propio juego, en modo lectura, para pasarlo a otro Android. */
public class AppProvider extends ContentProvider {
    static final Uri APP = Uri.parse("content://com.dominio.mundial.app/Dominio.apk");
    static final String TYPE = "application/vnd.android.package-archive";
    private File apk() { return new File(getContext().getApplicationInfo().sourceDir); }
    @Override public boolean onCreate() { return true; }
    @Override public String getType(Uri u) { return TYPE; }
    @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
        if (!APP.equals(u) || !"r".equals(mode)) throw new FileNotFoundException();
        return ParcelFileDescriptor.open(apk(), ParcelFileDescriptor.MODE_READ_ONLY);
    }
    @Override public Cursor query(Uri u, String[] cols, String s, String[] a, String o) {
        if (cols == null) cols = new String[]{OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE};
        MatrixCursor c = new MatrixCursor(cols); Object[] row = new Object[cols.length];
        for (int i = 0; i < cols.length; i++) row[i] = OpenableColumns.DISPLAY_NAME.equals(cols[i]) ? "Dominio.apk" : OpenableColumns.SIZE.equals(cols[i]) ? apk().length() : null;
        c.addRow(row); return c;
    }
    @Override public Uri insert(Uri u, ContentValues v) { return null; }
    @Override public int delete(Uri u, String s, String[] a) { return 0; }
    @Override public int update(Uri u, ContentValues v, String s, String[] a) { return 0; }
}
