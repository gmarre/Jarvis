package fr.racine.app;

import android.content.Context;
import android.print.PrintAttributes;
import android.print.PrintDocumentAdapter;
import android.print.PrintManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/**
 * Impression d'une fiche de révision (sprint C8). La vue web d'Android ignore
 * window.print() : on confie la page affichée au service d'impression
 * d'Android, qui propose aussi « Enregistrer au format PDF ».
 */
@CapacitorPlugin(name = "Impression")
public class ImpressionPlugin extends Plugin {

    @PluginMethod
    public void imprimer(PluginCall call) {
        String titre = call.getString("titre", "Fiche Racine");
        getActivity().runOnUiThread(() -> {
            try {
                PrintManager impression = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
                PrintDocumentAdapter document = getBridge().getWebView().createPrintDocumentAdapter(titre);
                PrintAttributes format = new PrintAttributes.Builder()
                    .setMediaSize(PrintAttributes.MediaSize.ISO_A4)
                    .build();
                impression.print(titre, document, format);
                call.resolve();
            } catch (Exception erreur) {
                call.reject("L'impression n'a pas pu démarrer : " + erreur.getMessage());
            }
        });
    }
}
