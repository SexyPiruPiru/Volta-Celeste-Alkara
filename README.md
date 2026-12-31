# Lunario di Alkara — Codex Astra (PWA)

Versione **PWA multi-file offline-first** costruita per restare **identica nell'aspetto e nelle funzionalità** al file singolo `lunario_di_alkara_codex_astra.html`.

Zero build step, zero bundler, zero CDN Tailwind: il CSS è precompilato localmente in `css/tailwind-bundle.css` così la grafica resta identica anche completamente offline.

## Struttura del progetto

```text
lunario-di-alkara-codex-astra-pwa/
├── index.html                  # Markup identico al file singolo + tag PWA
├── manifest.webmanifest        # Metadati PWA (nome, tema #090b12, icone)
├── sw.js                       # Service Worker cache-first + cache font Google
├── css/
│   ├── tailwind-bundle.css     # Tailwind v3.4 Preflight + tutte le utility usate
│   └── styles.css              # Blocco <style> originale invariato
├── js/
│   ├── data.js                 # 12 cicli, eventi fissi, catalogo celeste, nebulose
│   ├── state.js                # Stato globale, localStorage, fasi lunari, toast/modale
│   ├── sky-renderer.js         # Rendering Canvas (Astrolabio & Cupola) + hit-testing
│   ├── ui.js                   # Calendario, pannello ispettore (Giorno/Astro/Indice)
│   ├── app.js                  # Event listener, auto-salvataggio, init e ResizeObserver
│   └── pwa.js                  # Registrazione Service Worker e installazione app
└── icons/
    ├── icon.svg                # Emblema vettoriale occhio-astrolabio
    ├── icon-192.png            # Icona standard 192×192
    ├── icon-512.png            # Icona standard 512×512
    ├── icon-maskable-512.png   # Icona adattiva maskable Android 512×512
    └── apple-touch-icon.png    # Icona iOS 180×180
```

## Come usarla

- **Uso rapido in locale:** puoi aprire direttamente `index.html` nel browser (tutti gli script sono classici ordinati e non richiedono un server; il Service Worker viene registrato solo su `http://` o `https://`).
- **Sviluppo con VS Code Live Server:** apri la cartella nel progetto e avvia *Live Server* per testare anche il Service Worker e l'installazione PWA in locale.
- **Pubblicazione gratuita su GitHub Pages:** carica il contenuto della cartella nella root del repository (o in `/docs`) e attiva **Settings → Pages**. Sui browser compatibili la voce **Installa App (PWA)** apparirà automaticamente nel menu **Dati ▾**.

## Compatibilità dati e salvataggi

La chiave di salvataggio `localStorage` resta **`alkara_codex_astra_v2`** (identica al file singolo), quindi tutti i backup `.json` esportati dal file singolo possono essere importati senza alcuna modifica.
I font `Cinzel` e `Plus Jakarta Sans` vengono caricati da Google Fonts quando sei online e messi automaticamente in cache dal Service Worker per l'uso offline successivo (con fallback di sistema integrato).
