package fr.racine.app;

import android.os.Bundle;
import android.webkit.WebView;

import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /**
     * Texte agrandi au plus de 20 % (decision du 2 decembre 2026).
     * La vue web d'Android suit le reglage « Taille de police » du telephone
     * sans plafond, mais les boites de hauteur fixe ne grandissent pas : au-dela
     * de 120 %, le texte sortait des cases. L'ecran est dessine pour tenir a
     * 120 % ; un enfant qui voit mal garde un agrandissement.
     */
    static final float ZOOM_TEXTE_MAX = 1.2f;

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Module local de l'application : impression des fiches (sprint C8).
        registerPlugin(ImpressionPlugin.class);
        super.onCreate(savedInstanceState);
        plafonnerLeTexte();
    }

    /**
     * Le changement de taille de police n'est pas dans android:configChanges :
     * l'activite est recreee et onCreate repasse ici avec le nouveau reglage.
     */
    private void plafonnerLeTexte() {
        if (getBridge() == null) return;
        WebView vue = getBridge().getWebView();
        if (vue == null) return;
        float echelle = getResources().getConfiguration().fontScale;
        int zoom = Math.round(Math.min(echelle, ZOOM_TEXTE_MAX) * 100);
        vue.getSettings().setTextZoom(zoom);
    }
}
