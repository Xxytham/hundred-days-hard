package app.hundreddayshard;

import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.AudioFocusRequest;
import android.media.AudioManager;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.speech.tts.UtteranceProgressListener;

import java.util.Locale;
import java.util.Set;

/**
 * Says the count out loud when the screen can't be seen, with the phone's own voice (offline, US English), at the media
 * volume. A new number cuts off the one before. Music is turned down for the word only. Android needs a moment to start
 * the voice, so say("") gets it ready, and whatever is asked for before then is said once it is.
 */
final class Voice {
    private final Context ctx;
    private final AudioManager am;
    private final AudioFocusRequest focus;
    private final Handler h = new Handler(Looper.getMainLooper());
    private TextToSpeech tts;
    private boolean ready = false, held = false;
    private String waiting = "";
    private int n = 0;

    Voice(Context c) {
        ctx = c.getApplicationContext();
        am = (AudioManager) ctx.getSystemService(Context.AUDIO_SERVICE);
        focus = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN_TRANSIENT_MAY_DUCK).setAudioAttributes(sound()).build();
    }

    static boolean has(Context c) {
        return !c.getPackageManager().queryIntentServices(new Intent(TextToSpeech.Engine.INTENT_ACTION_TTS_SERVICE), 0).isEmpty();
    }

    private static AudioAttributes sound() {
        return new AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build();
    }

    // Music back up
    private final Runnable up = this::louder;
    // Nobody has counted for two minutes: let the voice go
    private final Runnable idle = this::release;

    /** On the main thread, like everything here. */
    void say(String text) {
        h.removeCallbacks(idle);
        h.postDelayed(idle, 120000);
        if (tts == null) {
            waiting = text;
            ready = false;
            final TextToSpeech[] mine = new TextToSpeech[1];
            mine[0] = tts = new TextToSpeech(ctx, status -> h.post(() -> { if (tts != null && tts == mine[0]) started(status == TextToSpeech.SUCCESS); }));
            return;
        }
        if (!ready) { waiting = text; return; }
        if (text.isEmpty()) return;
        h.removeCallbacks(up);
        if (!held && am != null) held = am.requestAudioFocus(focus) == AudioManager.AUDIOFOCUS_REQUEST_GRANTED;
        if (tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, String.valueOf(++n)) != TextToSpeech.SUCCESS) h.post(up);
    }

    private void started(boolean ok) {
        if (!ok) { release(); return; }
        try {
            tts.setLanguage(Locale.US);
            tts.setAudioAttributes(sound());
            tts.setSpeechRate(1.1f);
            // Keep the voice picked in the phone's settings when it's US English and works offline; else the best one that does
            android.speech.tts.Voice best = null, now = tts.getVoice();
            Set<android.speech.tts.Voice> all = tts.getVoices();
            if (all != null) for (android.speech.tts.Voice v : all) {
                if (!Locale.US.equals(v.getLocale()) || v.isNetworkConnectionRequired() || v.getFeatures().contains(TextToSpeech.Engine.KEY_FEATURE_NOT_INSTALLED)) continue;
                if (best == null || v.getQuality() > best.getQuality() || v.getQuality() == best.getQuality() && v.getLatency() < best.getLatency()) best = v;
            }
            if (best != null && (now == null || !Locale.US.equals(now.getLocale()) || now.isNetworkConnectionRequired())) tts.setVoice(best);
        } catch (Exception ignored) { } // its own voice then
        tts.setOnUtteranceProgressListener(new UtteranceProgressListener() {
            @Override public void onStart(String id) { }
            @Override public void onDone(String id) { over(id); }
            @Override public void onError(String id) { over(id); }
        });
        ready = true;
        String w = waiting;
        waiting = "";
        if (!w.isEmpty()) say(w);
    }

    private void over(String id) {
        h.post(() -> { if (id != null && id.equals(String.valueOf(n))) h.postDelayed(up, 150); });
    }

    private void louder() {
        if (held && am != null) am.abandonAudioFocusRequest(focus);
        held = false;
    }

    /** Stops in the middle of a word; the voice stays ready a while. */
    void quiet() {
        waiting = "";
        if (tts != null && ready) tts.stop();
        h.removeCallbacks(up);
        louder();
    }

    /** Lets the voice go. */
    void release() {
        h.removeCallbacksAndMessages(null);
        quiet();
        if (tts != null) tts.shutdown();
        tts = null;
        ready = false;
    }
}
