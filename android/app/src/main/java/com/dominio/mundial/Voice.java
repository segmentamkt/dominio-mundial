package com.dominio.mundial;

import android.content.Context;
import android.speech.tts.TextToSpeech;
import android.util.Log;
import android.webkit.JavascriptInterface;
import java.util.Locale;

/** Dice los anuncios con la voz en español del celular. Sin voz instalada, el juego sigue en silencio. */
final class Voice {
    private final TextToSpeech tts;
    private volatile boolean ready;

    Voice(Context c) {
        tts = new TextToSpeech(c.getApplicationContext(), s -> start(s));
    }
    private void start(int status) {
        if (status == TextToSpeech.SUCCESS && tts != null)
            for (String tag : new String[]{"es-CO", "es-MX", "es-US", "es-ES", "es"})
                if (tts.setLanguage(Locale.forLanguageTag(tag)) >= TextToSpeech.LANG_AVAILABLE) {
                    tts.setSpeechRate(1.08f); tts.setPitch(.9f); ready = true;
                    Log.i("DominioVoz", "lista " + tag); return;
                }
        Log.i("DominioVoz", "sin voz en español, estado " + status);
    }
    @JavascriptInterface public void say(String text, boolean now) {
        if (ready) tts.speak(text, now ? TextToSpeech.QUEUE_FLUSH : TextToSpeech.QUEUE_ADD, null, "anuncio");
    }
    @JavascriptInterface public void stop() { if (ready) tts.stop(); }
    void close() { ready = false; tts.shutdown(); }
}
