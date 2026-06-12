# Cele Baby Shower 🍼

App de lista de regalos para baby shower, construida con **TanStack Start + Supabase (Lovable Cloud)**.

---

## 📦 ¿Qué incluye este proyecto?

- Frontend en React + TanStack Start + Tailwind
- Base de datos en Supabase (la misma que ya está en uso, con todos los productos y datos actuales)
- Login de administrador restringido a `angelobrochon00@gmail.com`
- Login de invitados por RUT
- Carrito, sugerencias, chat, tutorial, etc.

---

## 🖥️ 1. Correr el proyecto en tu computador (local)

### Requisitos
Instala **Node.js 20+** y **Bun**:
- Node: https://nodejs.org/
- Bun: https://bun.sh/ (en Windows usa PowerShell: `powershell -c "irm bun.sh/install.ps1 | iex"`)

### Pasos
1. Descomprime el ZIP en una carpeta.
2. Abre una terminal dentro de esa carpeta.
3. Instala dependencias:
   ```bash
   bun install
   ```
4. Crea un archivo `.env` en la raíz (ya viene incluido, **no lo borres**). Debe contener:
   ```
   VITE_SUPABASE_URL="https://oqladycepgwozhvfkqjm.supabase.co"
   VITE_SUPABASE_PUBLISHABLE_KEY="sb_publishable_tGPHv1-cRT1wXR2f2k_I8g_6PYDnR_n"
   VITE_SUPABASE_PROJECT_ID="oqladycepgwozhvfkqjm"
   SUPABASE_URL="https://oqladycepgwozhvfkqjm.supabase.co"
   SUPABASE_PUBLISHABLE_KEY="sb_publishable_tGPHv1-cRT1wXR2f2k_I8g_6PYDnR_n"
   SUPABASE_PROJECT_ID="oqladycepgwozhvfkqjm"
   SUPABASE_SERVICE_ROLE_KEY="<<PEGAR AQUÍ TU SERVICE ROLE KEY>>"
   ```

   👉 La `SUPABASE_SERVICE_ROLE_KEY` la obtienes desde el panel de Supabase:
   **Project Settings → API → service_role (secret)**.
   *(Solo se necesita para correr localmente. En Lovable Cloud se inyecta automáticamente.)*

5. Levanta el servidor de desarrollo:
   ```bash
   bun run dev
   ```
6. Abre http://localhost:8080

---

## 🗄️ 2. Base de datos

La base de datos **sigue siendo la misma** que ya usas en Lovable Cloud. Mientras dejes las claves de Supabase del `.env` tal cual, verás los mismos productos, sugerencias, usuarios, etc.

Si más adelante quieres una base de datos propia, crea un proyecto nuevo en https://supabase.com y:
1. Reemplaza las variables `SUPABASE_*` en `.env`.
2. Ejecuta las migraciones que están en la carpeta `supabase/migrations/` (puedes copiarlas y pegarlas en el **SQL Editor** de Supabase).

---

## 🌐 3. Subir a GitHub

1. Crea una cuenta en https://github.com (si no tienes).
2. Crea un repositorio nuevo (botón verde **New**), por ejemplo `cele-baby-shower`. **No** marques "Add README".
3. En tu computador, dentro de la carpeta del proyecto:
   ```bash
   git init
   git add .
   git commit -m "Primer commit"
   git branch -M main
   git remote add origin https://github.com/TU_USUARIO/cele-baby-shower.git
   git push -u origin main
   ```
   (Reemplaza `TU_USUARIO` por tu usuario de GitHub.)

⚠️ **Importante:** El archivo `.env` contiene claves. Está protegido por `.gitignore`, así que **no** se sube a GitHub. Eso es lo correcto.

---

## 🚀 4. Publicar la web en internet (gratis)

La forma más fácil es **Vercel** o **Netlify**, ambas gratis.

### Opción A — Vercel (recomendado)
1. Entra a https://vercel.com y crea cuenta con tu GitHub.
2. Click en **Add New → Project**, elige tu repo `cele-baby-shower`.
3. En **Environment Variables**, agrega las mismas variables del `.env` (incluyendo `SUPABASE_SERVICE_ROLE_KEY`).
4. Click **Deploy**. En ~2 minutos tu sitio estará online en una URL como `cele-baby-shower.vercel.app`.

Cada vez que hagas `git push`, Vercel actualiza el sitio automáticamente. ✨

### Opción B — Netlify
Mismo flujo en https://netlify.com.

---

## ♻️ 5. Reutilizar el proyecto en otra cuenta de Lovable

1. Entra a la otra cuenta de Lovable y crea un proyecto nuevo en blanco.
2. Conecta esa cuenta a GitHub y enlaza el repo que subiste.
3. Lovable detectará el código y lo levantará automáticamente.
4. Activa **Lovable Cloud** en el nuevo proyecto para tener base de datos.
   - Si quieres mantener los mismos datos, deja las variables `SUPABASE_*` apuntando al proyecto Supabase actual.
   - Si quieres empezar desde cero, deja que Lovable Cloud cree una nueva, y luego corre las migraciones de `supabase/migrations/`.

---

## 🔑 Acceso administrador

- Email: `angelobrochon00@gmail.com`
- Contraseña: la que definiste (`Celestita.26`)
- URL admin: `/admin/login`

---

## 🆘 Si algo falla

- Revisa que `bun install` terminó sin errores.
- Revisa que el `.env` está en la raíz y con las variables correctas.
- En la consola del navegador (F12) verás los errores específicos.

¡Buena suerte con el baby shower! 🎉👶
