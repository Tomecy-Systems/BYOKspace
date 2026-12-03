# Security Policy & Architecture — Byokspace

> **Byokspace** (Bring-Your-Own-Key Space / Mosaicoder) is designed as a **privacy-first, client-side, zero-knowledge AI workspace**.
> This document details the security architecture, threat model, defensive controls, and vulnerability reporting procedures.

---

## 📑 Inhaltsverzeichnis / Table of Contents

1. [Sicherheitsphilosophie / Core Philosophy](#1-sicherheitsphilosophie--core-philosophy)
2. [Sicherheitslücken melden / Reporting a Vulnerability](#2-sicherheitslücken-melden--reporting-a-vulnerability)
3. [Bedrohungsmodell & Datenflüsse / Threat Model & Data Flows](#3-bedrohungsmodell--datenflüsse--threat-model--data-flows)
4. [API-Keys & Secrets Management](#4-api-keys--secrets-management)
5. [Edge API & SSRF-Schutzmatrix (`/api/*`)](#5-edge-api--ssrf-schutzmatrix-api)
6. [Workflow Hub: Web Worker Sandboxing](#6-workflow-hub-web-worker-sandboxing)
7. [Plugin-System: Iframe-Isolation & Manifest-Berechtigungen](#7-plugin-system-iframe-isolation--manifest-berechtigungen)
8. [HTML- & DOM-Sanitization (`sanitizePluginHtml`)](#8-html--dom-sanitization-sanitizepluginhtml)
9. [Dateisystem-Sicherheit & Path Traversal Prevention](#9-dateisystem-sicherheit--path-traversal-prevention)
10. [HTTP-Sicherheitsheader (CSP, Anti-Clickjacking)](#10-http-sicherheitsheader-csp-anti-clickjacking)
11. [Sichere Backups & Export-Hygiene](#11-sichere-backups--export-hygiene)
12. [Sicherheits-Best-Practices für Nutzer](#12-sicherheits-best-practices-für-nutzer)

---

## 1. Sicherheitsphilosophie / Core Philosophy

Byokspace basiert auf dem Grundsatz **„Zero Third-Party Data Access“**:
* **Kein zentrales Nutzer-Backend:** Es gibt keine zentrale Benutzerdatenbank, kein Benutzer-Tracking und keine serverseitige Profilspeicherung.
* **Clientseitige Datenhaltung:** Quellcode, Chatverläufe, Medien und Konfigurationen verbleiben vollständig im Browser des Nutzers (via `localStorage`, `IndexedDB` und Chromium `File System Access API`).
* **Bring Your Own Key (BYOK):** Der Nutzer verwendet ausschließlich seine eigenen API-Schlüssel (OpenAI, Anthropic, DeepSeek, Google Gemini, ElevenLabs, Kie.ai etc.). Die Schlüssel werden direkt von der Client-Anwendung an den jeweiligen Provider gesendet.
* **Stateless Relay Only:** Wo Browser-CORS-Beschränkungen direkte Aufrufe verhindern, agieren die Edge-Routen (`/api/chat`) ausschließlich als transparenter, zustandsloser Tunnel – ohne Caching, Logging oder Persistierung von Tokens oder Payloads.

---

## 2. Sicherheitslücken melden / Reporting a Vulnerability

Wir nehmen die Sicherheit von Byokspace sehr ernst. Wenn Sie eine Sicherheitslücke oder ein potenzielles Risiko entdecken, melden Sie dies bitte verantwortungsbewusst (Responsible Disclosure):

* **Kontakt:** Erstellen Sie ein privates GitHub Security Advisory über das Repository:
  `https://github.com/Tomecy-Systems/Byokspace/security/advisories/new`
* **Bitte nicht öffentlich:** Veröffentlichen Sie Sicherheitslücken **nicht** in öffentlichen GitHub Issues oder Diskussionsforen, bevor ein Fix bereitgestellt wurde.
* **Erforderliche Angaben:**
  - Eine detaillierte Beschreibung der Schwachstelle (Art des Risikos, betroffene Komponenten).
  - Ein reproduzierbares Proof-of-Concept (Schritt-für-Schritt-Anleitung oder Beispiel-Payload).
  - Mögliche Auswirkungen und empfohlene Behebungsmaßnahmen.
* **Reaktionszeit:** Wir prüfen eingehende Berichte in der Regel innerhalb von 48 Stunden und stellen sicherheitsrelevante Updates prioritär bereit.

---

## 3. Bedrohungsmodell & Datenflüsse / Threat Model & Data Flows

```
┌────────────────────────────────────────────────────────────────────────┐
│                        CLIENT BROWSER (Sandboxed)                      │
│                                                                        │
│   ┌─────────────────────┐                 ┌────────────────────────┐   │
│   │   Code & Chat UI    │                 │   Plugin Sandbox       │   │
│   │   (Main React DOM)  │◄── postMessage ─┤   (<iframe sandbox>)   │   │
│   └──────────┬──────────┘                 └────────────────────────┘   │
│              │                                                         │
│              ├─────── Web Worker (Isolated Thread)                     │
│              │        └─ Workflow Hub Code Execution (No DOM/Storage)  │
│              │                                                         │
│              ▼                                                         │
│     LocalStorage / IndexedDB                                           │
│     (Plaintext Keys & History)                                         │
└──────────────┬─────────────────────────────────────────────────────────┘
               │
      Direct HTTPS / Edge Relay
               │
               ▼
┌──────────────────────────────────────────────┐
│  Stateless Edge Proxy (/api/chat)            │
│  - Enforces HTTPS                            │
│  - Strict SSRF Blocklist (Private IPs/IPv6)  │
│  - No Logging / No Token Caching             │
└──────────────┬───────────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────┐
│  Upstream AI Providers                       │
│  (OpenAI, Anthropic, ElevenLabs, etc.)       │
└──────────────────────────────────────────────┘
```

### Potenzielle Angriffsvektoren & Gegenmaßnahmen:
1. **Bösartige Workflows:** Ein geteiltes Workflow-JSON könnte versuchen, Tokens aus dem `localStorage` auszulesen ➔ **Abgewehrt durch Web Worker Isolation & Global Variable Shadowing**.
2. **Manipulierte Drittanbieter-Plugins:** Ein Community-Plugin könnte versuchen, auf Host-DOM oder Speicher zuzugreifen ➔ **Abgewehrt durch `iframe sandbox="allow-scripts"` ohne `allow-same-origin` + DOM-Sanitization**.
3. **Server-Side Request Forgery (SSRF):** Ein Angreifer versucht über `/api/chat` interne Netzwerke oder Cloud-Metadaten abzufragen ➔ **Abgewehrt durch mehrstufige IP- und Host-Validierung**.
4. **Klartext-Exfiltration:** API-Keys werden über unsicheres HTTP gesendet ➔ **Abgewehrt durch strikte HTTPS-Validierung**.
5. **Clickjacking:** Einbettung von Byokspace in fremde Iframes ➔ **Empfehlung: `X-Frame-Options: DENY` bzw. `frame-ancestors 'none'` am Hosting-/Proxy-Layer setzen** (derzeit nicht über `vercel.json` erzwungen).

---

## 4. API-Keys & Secrets Management

* **Speicherung:** API-Keys werden lokal im Browser-`localStorage` (`vibe_endpoints_v3`, `vibe_key_*`) abgelegt.
* **Keine Drittanbieter-Weitergabe:** Schlüssel werden ausschließlich autorisiert an die vom Nutzer gewählten Endpoints gesendet.
* **Transportverschlüsselung:** Externe Verbindungen über das Gateway `/api/chat` setzen zwingend TLS/HTTPS voraus. Unverschlüsselte `http://`-Verbindungen zu Remote-Hosts werden serverseitig abgewiesen.
* **Lokale Endpoints (Ollama / LM Studio):** Lokale Entwickler-Tools laufen direkt im Browser über `http://localhost:...` oder `http://127.0.0.1:...` und werden **niemals** über externe Server oder das Edge-Relay geschleift.

---

## 5. Edge API & SSRF-Schutzmatrix (`/api/*`)

Die Vercel Edge Routen (`/api/chat`, `/api/search`, `/api/verify-license`) sind gegen SSRF (Server-Side Request Forgery) und Ressourcenmissbrauch gehärtet:

### Strikte Host- & IP-Prüfung (`isPrivateHost`):
* **Protokoll-Erzwingung:** Nur `https:` ist für ausgehende Relay-Verbindungen zulässig.
* **Gesperrte IPv4-Bereiche:**
  - `0.0.0.0/8` (Current Network)
  - `10.0.0.0/8` (Privates Klasse-A-Netz)
  - `100.64.0.0/10` (Carrier-Grade NAT)
  - `127.0.0.0/8` (Loopback / Localhost)
  - `169.254.0.0/16` (Link-Local & Cloud-Metadaten)
  - `172.16.0.0/12` (Privates Klasse-B-Netz)
  - `192.0.0.0/24` & `192.0.2.0/24` (IETF / Testnet)
  - `192.168.0.0/16` (Privates Klasse-C-Netz)
  - `198.18.0.0/15` & `198.51.100.0/24` (Benchmarking / Testnet-2)
  - `203.0.113.0/24` (Testnet-3)
  - `224.0.0.0/4` & `240.0.0.0/4` (Multicast & reservierte Bereiche)
* **Gesperrte IPv6-Bereiche:**
  - `::1`, `::` (Loopback / Unspecified)
  - `fe80::/10` (Link-Local)
  - `fc00::/7` & `fd00::/7` (Unique Local)
  - `::ffff:0:0/96` (IPv4-mapped IPv6)
* **Gesperrte Cloud-Metadaten-Hostnamen:**
  - `169.254.169.254` (AWS, GCP, Azure Instance Metadata)
  - `metadata.google.internal`
  - `metadata.azure.com`
  - `instance-data`
* **Gesperrte TLDs & DNS-Rebinding-Domains:**
  - `*.local`, `*.internal`, `*.lan`, `*.home`, `*.corp`, `*.intra`
  - `*.nip.io`, `*.sslip.io`, `*.localtest.me`, `*.lvh.me`, `*.vcap.me`, `*.fwh.is`
* **Alternative IP-Darstellungen geblockt:**
  - Reine Integer-IPs (z. B. `http://2130706433`)
  - Hexadezimale IPs (z. B. `http://0x7f000001`)
  - Oktale Adressen mit führenden Nullen (z. B. `0177.0.0.1`)

### CORS-Härtung & Payload-Limits:
* Keine unreflektierte `*`-Freigabe bei sensiblen Routen.
* Payloads sind auf maximal 10 MB beschränkt (z. B. für Bildgenerierungs-Uploads).
* Suchanfragen (`/api/search`) sind auf 300 Zeichen und maximal 10 Ergebnisse begrenzt.

---

## 6. Workflow Hub: Web Worker Sandboxing

Im Workflow Hub können visuelle Datenfluss-Pipelines JavaScript-Code (`codeNode`) und Verzweigungslogik (`logicNode`) ausführen:

* **Thread-Isolation:** Skripte werden im Browser innerhalb eines dedizierten **Blob Web Workers** ausgeführt.
  - Der Worker besitzt **keinen Zugriff** auf den DOM-Baum (`document`), das Hauptfenster (`window`) oder Browser-Speicher (`localStorage`, `sessionStorage`, `indexedDB`).
* **API-Sperre im Worker:** Globale APIs wie `fetch`, `XMLHttpRequest`, `WebSocket` und `indexedDB` werden im Worker-Scope überschrieben (`undefined`), um unbefugte Netzwerk-Exfiltration zu unterbinden.
* **Execution Timeout:** Ein Timer bricht Skripte nach **3.000 ms** (bzw. 1.500 ms bei Logik-Nodes) hart ab, um Browser-Blockaden durch Endlosschleifen zu verhindern.
* **Strict-Scope Fallback:** Sollte die Worker-Initialisierung scheitern, greift eine Strict-Mode-Kapselung mit Shadowing aller sensiblen Globals (`localStorage`, `process`, `cookieStore`, `parent`, `top`, etc.).

---

## 7. Plugin-System: Iframe-Isolation & Manifest-Berechtigungen

Byokspace ermöglicht die Erweiterung durch Plugins:

* **Iframe-Sandbox:** Drittanbieter-Plugins werden in einem separaten Iframe ausgeführt mit:
  ```html
  <iframe sandbox="allow-scripts"></iframe>
  ```
  *(Bewusst **ohne** `allow-same-origin`, sodass kein direkter Zugriff auf Cookies, LocalStorage, IndexedDB oder das Parent-DOM möglich ist).*
* **Kommunikations-Token:** Die Kommunikation zwischen Host und Plugin erfolgt über `window.postMessage` mit einem kryptografisch zufälligen Laufzeit-Token. Nachrichten ohne valides Token oder von fremden Fenstern werden ignoriert.
* **Feingliedrige Berechtigungen (Manifest):**
  Plugins müssen Berechtigungen explizit deklarieren:
  - `editor:read` / `editor:write`: Zugriff auf den aktiven Editor
  - `workspace:read` / `workspace:write`: Dateisystem-Zugriff im geöffneten Projekt
  - `ai:invoke`: KI-Vervollständigungen anfordern (die Aufrufe führt der Host stellvertretend aus – der API-Key wird **nicht** an das Plugin weitergegeben!)
  - `storage`: Isolierter Key-Value-Speicher mit Plugin-Präfix

---

## 8. HTML- & DOM-Sanitization (`sanitizePluginHtml`)

Um UI-Snippets von Plugins sicher darzustellen, durchläuft jeder HTML-Snapshot vor dem Einfügen in das Host-DOM eine mehrstufige Bereinigung:

* **Entfernte Tags:** `<script>`, `<iframe>`, `<object>`, `<embed>`, `<form>`, `<base>`, `<meta>`, `<applet>`, `<frame>`, `<foreignobject>`, `<animate>`, `<set>`.
* **Entfernte Attribute:**
  - Sämtliche Inline-Event-Handler (`onclick`, `onerror`, `onload`, `onmouseover` etc.).
  - Interaktions-Hijacking: `formaction`, `autofocus`, `srcdoc`, `ping`.
* **Gesperrte URL-Schemata:**
  - `javascript:`, `vbscript:`, `file:`.
  - Sämtliche `data:`-URIs, **außer** sichere Bildformate (`data:image/png`, `data:image/jpeg`, `data:image/webp`, `data:image/svg+xml`).

---

## 9. Dateisystem-Sicherheit & Path Traversal Prevention

Dateizugriffe erfolgen über die standardisierte Chromium `File System Access API`:

* **Nutzer-Zustimmung:** Der Nutzer wählt den Projektordner explizit über den nativen System-Dialog aus (`showDirectoryPicker`).
* **Path-Traversal-Schutz (`sanitizeAndValidateSegments`):**
  - Pfade werden vor Lese-, Schreib- oder Löschoperationen normalisiert.
  - Segmente wie `..`, `.` oder Null-Bytes (`\0`) werden strikt abgewiesen.
* **Snapshot- & Undo-System:** Bevor KI-Assistenten Dateien verändern oder neu anlegen, wird ein Snapshot der Datei im Arbeitsspeicher/IndexedDB gesichert. Der Nutzer kann Änderungen mit einem Klick (`↩️ Rückgängig`) vollständig revidieren.

---

## 10. HTTP-Sicherheitsheader (CSP, Anti-Clickjacking)

In der aktuellen `vercel.json` sind ausschließlich SPA-Rewrites (`/api/(.*)` und `/(.*)`) konfiguriert; restriktive Security-Header wurden entfernt, da sie das Laden externer Provider-/Media-Ressourcen blockiert haben.

Für produktive Deployments empfiehlt sich bei Bedarf die gezielte Konfiguration folgender Header auf Hosting- oder Reverse-Proxy-Ebene:

| Header | Empfohlener Wert / Zweck |
| :--- | :--- |
| **`X-Frame-Options`** | `DENY` — Verhindert Clickjacking-Angriffe durch Einbettung in fremde Iframes. |
| **`X-Content-Type-Options`** | `nosniff` — Verhindert MIME-Type-Sniffing im Browser. |
| **`Referrer-Policy`** | `strict-origin-when-cross-origin` — Verhindert Leakage von Pfadparametern. |
| **`Permissions-Policy`** | `camera=(), geolocation=(), microphone=(self)` — Schränkt ungenutzte Hardware ein. |
| **`Content-Security-Policy`** | Auf die genutzten Provider-Endpunkte und `blob:`/`data:`-Sandbox-Iframes abgestimmte Richtlinie. |

---

## 11. Sichere Backups & Export-Hygiene

Beim Export von Einstellungen und Profilen (`SettingsView.jsx` / `settingsBackup.js`):

* **Sicherheitsabfrage beim Export:** Hat der Nutzer API-Keys konfiguriert, wird er vor dem Download gefragt:
  - **Option 1 (Empfohlen):** *Sicher OHNE API-Keys exportieren* (ideal zum Teilen von Profilen, Workflows und Studio-Settings).
  - **Option 2:** *Mit API-Keys exportieren* (nur für persönliche, verschlüsselte Backups – mit deutlicher Warnung).
* **Automatisches Bereinigen:** Bei deaktivierter Key-Option werden alle `apiKey`-Felder, `vibe_key_*`-Schlüssel und Lizenz-Tokens aus der generierten JSON-Datei entfernt.

---

## 12. Sicherheits-Best-Practices für Nutzer

Obwohl Byokspace umfangreiche Schutzmechanismen bereitstellt, empfehlen wir folgende Verhaltensweisen:

1. **Provider-Schlüssel einschränken:**
   - Nutzen Sie bei Ihren KI-Providern (OpenAI, Anthropic etc.) separate API-Keys mit Budget-Limits und Berechtigungseinschränkungen (Scopes).
2. **Workflows aus Drittquellen prüfen:**
   - Importieren Sie Workflow-Dateien (`.json`) nur von vertrauenswürdigen Quellen.
3. **Backups schützen:**
   - Wenn Sie Backups inklusive API-Keys anlegen, speichern Sie diese niemals in öffentlichen Repositories oder unverschlüsselten Cloud-Ordnern.
4. **Browser auf aktuellem Stand halten:**
   - Verwenden Sie moderne Chromium-basierte Browser (Chrome, Edge, Brave), um von aktuellen Sicherheits-Features der File System Access API und Web Worker Sandbox zu profitieren.
