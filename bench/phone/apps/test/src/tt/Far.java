package tt;
import android.content.*; import android.net.Uri; import android.os.ParcelFileDescriptor; import java.io.*; import java.nio.file.*;
/** A place far away, as Drive is: what's written there is only handed out again after a while (content://tt.far/<name>?s=<seconds>). */
public class Far extends ContentProvider {
  private File f(String n) { return new File(getContext().getCacheDir(), n); }
  @Override public ParcelFileDescriptor openFile(Uri u, String mode) throws FileNotFoundException {
    File in = f("in" + u.getLastPathSegment()), shown = f("shown" + u.getLastPathSegment()); long s = Long.parseLong(u.getQueryParameter("s"));
    if (mode.contains("w")) return ParcelFileDescriptor.open(in, ParcelFileDescriptor.MODE_WRITE_ONLY | ParcelFileDescriptor.MODE_CREATE | ParcelFileDescriptor.MODE_TRUNCATE);
    try { if (in.exists() && System.currentTimeMillis() - in.lastModified() >= s * 1000) Files.copy(in.toPath(), shown.toPath(), StandardCopyOption.REPLACE_EXISTING); else if (!shown.exists()) shown.createNewFile(); } catch (IOException e) { throw new FileNotFoundException(); }
    return ParcelFileDescriptor.open(shown, ParcelFileDescriptor.MODE_READ_ONLY);
  }
  @Override public boolean onCreate() { return true; }
  @Override public android.database.Cursor query(Uri u, String[] a, String b, String[] c, String d) { return null; }
  @Override public String getType(Uri u) { return "application/json"; }
  @Override public Uri insert(Uri u, ContentValues v) { return null; }
  @Override public int delete(Uri u, String a, String[] b) { return 0; }
  @Override public int update(Uri u, ContentValues v, String a, String[] b) { return 0; }
}
