package app.hundreddayshard;

/**
 * How the widget's list goes into the room there is (v1.35): in how many columns, how large, and how wide each column is, so that every
 * task is there, its name whole and easy to hit. It only depends on the names, the size of the widget and the phone's text size, so
 * nothing moves when something is ticked. Plain sums, all in dp: bench/tests/widget.mjs runs it on a computer.
 */
final class Fit {
    static final float BOX = 23, GAP = 10; // a box with the room after it; between two columns
    static final float LINE = 1.18f, SMALL = 13; // the height of a line of text; nothing in the app is smaller than this

    int cols = 1, rows = 1, lines = 1, show, cut, wrap; // show: how many of them there's room for; cut: how many names aren't whole; wrap: how many are on two lines
    private int first, skip;        // places left empty, so the second lot starts at the top of the last column
    float text = 14, high;          // the height of a row
    float[] wide;                   // the columns
    double worth;                   // how far from right, for choosing between two ways: 0 is every name whole, in rows a finger can't miss

    private Fit() { }

    /** wide: each one's text at a text size of 1; whole: those with a number, "Steps 5,409", whose name is never cut for a longer one's sake.
     *  first: how many at the start belong together, so the others get a column of their own where that's possible. want: the size the text
     *  should have. max: the tallest a row may get. */
    static Fit best(float[] wide, boolean[] whole, int first, float w, float h, float want, float max) {
        Fit best = null;
        for (int cols = 1; cols <= 3; cols++) {
            float room = (w - GAP * (cols - 1)) / cols;
            if (cols > 1 && room < BOX + 60) break;
            for (float t = want; t >= SMALL; t -= 0.5f) {
                Fit f = one(wide, whole, first, w, h, want, max, cols, t);
                if (best == null || f.worth < best.worth - 0.01) best = f;
            }
        }
        return best;
    }

    private static Fit one(float[] wide, boolean[] whole, int first, float w, float h, float want, float max, int cols, float t) {
        Fit f = new Fit();
        int n = wide.length, room = Math.max(1, (int) Math.floor(h / Math.max(17.5f, t * LINE + 2.2f))), rows = Math.max(1, Math.min(room, (n + cols - 1) / cols));
        f.cols = cols;
        f.rows = rows;
        f.text = t;
        f.high = Math.min(max, h / rows);
        f.show = Math.min(n, rows * cols);
        f.lines = f.high >= 2 * t * LINE + 4 ? 2 : 1;
        f.first = first;
        if (cols > 1 && f.show == n && first > 0 && first < n && first <= (cols - 1) * rows && n - first <= rows) f.skip = (cols - 1) * rows - first;
        f.wide = f.columns(wide, whole, w, t);
        int out = n - f.show + (f.show < n ? 1 : 0); // the last place says how many more there are
        double cut = 0;
        for (int i = 0; i < f.show; i++) {
            float has = (f.wide[f.col(i)] - BOX) * (f.lines == 2 ? 1.75f : 1), needs = wide[i] * t; // two lines never fill up quite
            if (needs > has) { f.cut++; cut += (whole[i] ? 2 : 0.8) + (needs - has) / needs; }
        }
        f.wrap = f.lines == 2 && cut == 0 ? wraps(wide, f, t) : 0;
        f.worth = out * 60 + cut * 14 + Math.max(0, 27 - f.high) * 1.5 + (want - t) * 3 + (cols - 1) * 1.5 + (cols > 2 ? 4 : 0) + f.wrap * 1.5;
        return f;
    }

    private static int wraps(float[] wide, Fit f, float t) {
        int n = 0;
        for (int i = 0; i < f.show; i++) if (wide[i] * t > f.wide[f.col(i)] - BOX) n++;
        return n;
    }

    /** Each column what its longest name needs, and the same share of what's left over. Too little: the ones with numbers in them have theirs
     *  first, then the narrow ones, and the rest share. */
    private float[] columns(float[] wide, boolean[] whole, float w, float t) {
        float[] need = new float[cols], must = new float[cols], out = new float[cols];
        for (int i = 0; i < show; i++) {
            float x = BOX + wide[i] * t + 1;
            need[col(i)] = Math.max(need[col(i)], x);
            if (whole[i]) must[col(i)] = Math.max(must[col(i)], Math.min(x, w / 2));
        }
        float left = w - GAP * (cols - 1);
        int open = cols;
        for (boolean more = true; more && open > 0; ) {
            more = false;
            for (int i = 0; i < cols; i++) {
                float share = left / open, x = need[i] <= share ? need[i] : must[i] > share ? must[i] : 0;
                if (out[i] > 0 || x == 0) continue;
                out[i] = Math.min(x, left);
                left -= out[i];
                more = true;
                if (--open == 0) break;
            }
        }
        for (int i = 0; i < cols; i++) if (open > 0) { if (out[i] == 0) out[i] = left / open; } else out[i] += left / cols;
        return out;
    }

    private int col(int i) { return (i < first ? i : i + skip) / rows; }

    /** Which one goes there, or -1. */
    int at(int col, int row) {
        int i = col * rows + row;
        if (i >= first) i = i < first + skip ? -1 : i - skip;
        return i < show ? i : -1;
    }

    /** The evening's reminder, whose letters are as large as the phone has them: two on a row where they fit whole, one that's too long for that
     *  on a row of its own. rows: which ones, in their order as far as that goes; left: how wide the first column is. */
    static final class Two { java.util.List<int[]> rows; float left; }

    static Two two(float[] need, float w, boolean halves) {
        Two best = null;
        float half = (w - GAP) / 2;
        for (int k = -1; k < need.length; k++) {
            float l = k < 0 ? half : need[k], r = w - GAP - l;
            if (l < half || r < BOX + 30 || halves && k >= 0) continue;
            int n = need.length;
            boolean[] used = new boolean[n];
            java.util.List<int[]> rows = new java.util.ArrayList<>();
            for (int i = 0; i < n; i++) if (need[i] > l) { rows.add(new int[] {i}); used[i] = true; }
            for (int i = 0; i < n; i++) if (need[i] > r && !used[i]) { // it only goes on the left: the next short one goes beside it
                int by = -1;
                for (int j = 0; j < n && by < 0; j++) if (!used[j] && need[j] <= r) by = j;
                used[i] = true;
                if (by >= 0) used[by] = true;
                rows.add(by < 0 ? new int[] {i} : new int[] {i, by});
            }
            for (int i = 0, one = -1; i < n; i++) if (!used[i]) {
                if (one < 0) { one = rows.size(); rows.add(new int[] {i}); } else { rows.set(one, new int[] {rows.get(one)[0], i}); one = -1; }
            }
            if (best != null && (rows.size() > best.rows.size() || rows.size() == best.rows.size() && l >= best.left)) continue;
            rows.sort((a, b) -> a[0] - b[0]);
            best = new Two();
            best.rows = rows;
            best.left = l;
        }
        return best;
    }

    /** The names of people beside each other: the short ones whole, a long one is cut where they'd run into each other. */
    static float[] share(float[] need, float room) {
        float[] out = new float[need.length];
        boolean[] set = new boolean[need.length];
        for (int k = need.length; k > 0; k--) {
            int at = -1;
            for (int i = 0; i < need.length; i++) if (!set[i] && (at < 0 || need[i] < need[at])) at = i;
            out[at] = Math.max(0, Math.min(need[at], room / k));
            room -= out[at];
            set[at] = true;
        }
        return out;
    }
}
