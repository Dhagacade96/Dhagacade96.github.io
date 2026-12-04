# Portfolio-ga Mohamed Yasiin Dhagacade — Nooca BILAASHKA ah (GitHub Pages)

Noocan wax lacag ah kuuma baahna. Website-ka, sawirrada iyo xogta oo dhan waxay ku jiraan akoonkaaga **GitHub**, oo bilaash ah.

- Ciwaanka website-kaagu wuxuu noqonayaa: **`https://MAGACAAGA.github.io`**
- Ciwaankaasi ma is beddelo, sidaas darteed **QR code-kaagu weligiis wuu shaqeynayaa**.
- Admin-ka waxaad ka furaysaa: **`https://MAGACAAGA.github.io/admin/`**

---

## Tallaabada 1 — Samee akoon GitHub (bilaash)

1. Tag **https://github.com/signup**
2. Geli email-kaaga, password, iyo **username**.
   - ⚠️ Username-ka si fiican u dooro, maxaa yeelay wuxuu noqonayaa ciwaanka website-kaaga.
   - Tusaale: `mohamedyasiin` → website-ku wuxuu noqonayaa `https://mohamedyasiin.github.io`
3. Xaqiiji email-kaaga.

## Tallaabada 2 — Samee "repository" (meesha website-ku ku jiro)

1. Tag **https://github.com/new**
2. **Repository name**: qor si sax ah `MAGACAAGA.github.io`
   - Tusaale: haddii username-kaagu yahay `mohamedyasiin`, qor `mohamedyasiin.github.io`
3. Dooro **Public**.
4. Riix **Create repository**.

## Tallaabada 3 — Geli faylasha website-ka

1. Fur folder-ka zip-ka laga soo saaray (**MYD-Portfolio-Free**).
2. Bogga repository-ga cusub, riix link-ga **"uploading an existing file"**.
3. **Dhammaan waxa ku jira folder-ka** (ha qaadan folder-ka laftiisa, ee waxa gudihiisa ku jira) jiid oo ku dhex rid bogga. Waxaa ku jira: `admin`, `css`, `data`, `img`, `js`, `uploads`, `index.html`, iyo `README.md`.
4. Hoos u deg, kadib riix **Commit changes**.

## Tallaabada 4 — Shid GitHub Pages

1. Repository-ga gudihiisa, riix **Settings** (sare) → **Pages** (bidix).
2. **Source**: dooro **Deploy from a branch**.
3. **Branch**: dooro `main` iyo `/ (root)`, kadib riix **Save**.
4. Sug 1–2 daqiiqo, kadib fur `https://MAGACAAGA.github.io`. Website-kaaga waa online! 🎉

## Tallaabada 5 — Samee "token" si admin-ku u keydiyo isbeddelada

Token-ku waa sida fure: wuxuu admin-ka u oggolaanayaa inuu wax ku keydiyo repository-gaaga.

1. Tag **https://github.com/settings/personal-access-tokens/new**
2. **Token name**: `portfolio admin`
3. **Expiration**: dooro muddada ugu dheer ee la heli karo. Marka uu dhaco, mid cusub ayaad samaysan doontaa.
4. **Repository access**: dooro **Only select repositories**, kadib dooro `MAGACAAGA.github.io`.
5. **Permissions → Repository permissions → Contents**: dooro **Read and write**.
6. Riix **Generate token**, kadib **koobiyee** token-ka (wuxuu ku bilaabmaa `github_pat_...`).
   - ⚠️ Token-ka cidna ha siin, hana dhigin meel dadku arki karaan.

## Tallaabada 6 — Gal admin-ka

1. Fur `https://MAGACAAGA.github.io/admin/`
2. Ku dheji token-ka, kadib riix **Sign in**.
   - Username-ka iyo repository-ga si toos ah ayaa loo gartaa. Haddii aan la garan, riix **Repository settings** oo qor.
3. Hal mar ayaad ku samaynaysaa qalab kasta (laptop, taleefan). Browser-ku wuu xasuustaa.

## Tallaabada 7 — Diyaari portfolio-ga

1. **Profile & contact**: geli email-kaaga, WhatsApp, link-yada Facebook/TikTok, iyo **Website address** = `https://MAGACAAGA.github.io`. Kadib riix **Save profile**.
2. **Videos & projects**: riix **Delete all samples**, kadib **Add video** si aad u geliso muuqaalladaada dhabta ah.
3. **Pages & accounts**: geli link-yada bogaggaaga (Facebook-kaaga, bogga PSU, TikTok-kaaga).
4. **QR code & wallpaper**: soo deji QR code-ka (PNG/SVG) iyo sawirka lock screen-ka.

---

## Su'aalaha badanaa la is weydiiyo

**Maxaa isbeddelkaygu u muuqan waayay?**
GitHub Pages wuxuu u baahan yahay **ilaa 1 daqiiqo** si uu u daabaco isbeddel kasta. Sug, kadib bogga refresh garee.

**Sidee muuqaal loogu daraa?**
TikTok ama Facebook, fur muuqaalka → **Share → Copy link**. Admin-ka → **Add video**, link-ga ku dheji, dooro bogga lagu daabacay, qor cinwaanka, kadib keydi.

**Thumbnail (sawirka muuqaalka):**
- TikTok: riix **Get thumbnail from link**.
- Facebook: muuqaalka meel qurux badan ka jooji, screenshot qaad, kadib riix **Upload image**.

**Token-kaygii wuu dhacay ("expired"):**
Samee mid cusub (Tallaabada 5), kadib admin-ka mar kale ku gal.

**Ma lumi karaa xogtaydu?**
Maya. GitHub wuxuu keydiyaa taariikhda isbeddel kasta, admin-kana waxaad ka soo dejisan kartaa backup (**Backup & storage**).

**Lock screen-ka laptop-ka:**
- Windows: Settings → Personalization → Lock screen → Picture → Browse → dooro sawirka.
- Mac: System Settings → Wallpaper → Add Photo.

**Repository-gu waa "Public". Ma khatar baa?**
Maya. Waxa ku jira waa uun waxa website-kaaga ka muuqda. Token-kaagu kuma jiro repository-ga; wuxuu ku jiraa browser-kaaga oo keliya.

---

### Faylasha

```
index.html          Bogga website-ka
css/site.css        Naqshadda website-ka
js/site.js          Shaqada website-ka (filter, search, QR)
js/data.js          Akhrinta xogta
js/qrcode.js        Samaynta QR code (adeeg dibadeed looma baahna)
data/site.json      XOGTAADA: muuqaallada, bogagga, profile-ka (admin-ka ayaa beddela)
uploads/            Sawirrada aad admin-ka ka soo geliso
img/                Sawirkaaga iyo astaanta (favicon)
admin/              Admin dashboard-ka
```
