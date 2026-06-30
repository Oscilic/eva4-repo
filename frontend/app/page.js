'use client';

import { useEffect, useMemo, useState } from 'react';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';

async function api(path, { method = 'GET', body, auth = true, isFormData = false } = {}) {
  const headers = {};
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  if (!isFormData) headers['Content-Type'] = 'application/json';
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers,
    body: body ? (isFormData ? body : JSON.stringify(body)) : undefined
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || 'Error en la solicitud');
  }
  return data;
}

export default function HomePage() {
  const [mode, setMode] = useState('login');
  const [token, setToken] = useState(null);
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [publicGalleries, setPublicGalleries] = useState([]);
  const [myGalleries, setMyGalleries] = useState([]);
  const [selectedGallery, setSelectedGallery] = useState(null);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [galleryForm, setGalleryForm] = useState({ title: '', description: '', visibility: 'private' });
  const [photoForm, setPhotoForm] = useState({ galleryId: '', title: '', description: '', imageUrl: '', image: null });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const storedToken = localStorage.getItem('token');
    if (storedToken) {
      setToken(storedToken);
      loadProfile(storedToken);
    } else {
      setLoading(false);
    }
    loadPublicGalleries();
  }, []);

  const loadPublicGalleries = async () => {
    try {
      const res = await api('/galleries/public', { auth: false });
      setPublicGalleries(res.data?.galleries || []);
    } catch (e) {
      console.error(e);
    }
  };

  const loadProfile = async (storedToken) => {
    try {
      const res = await api('/auth/me', { auth: true });
      setUser(res.data?.user || null);
      setToken(storedToken);
      loadMyGalleries();
    } catch (e) {
      localStorage.removeItem('token');
      setToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const loadMyGalleries = async () => {
    try {
      const res = await api('/galleries/my');
      setMyGalleries(res.data?.galleries || []);
      if (!photoForm.galleryId && (res.data?.galleries || []).length) {
        setPhotoForm((prev) => ({ ...prev, galleryId: String(res.data.galleries[0].id) }));
      }
    } catch (e) {
      setError(e.message);
    }
  };

  const openGallery = async (id) => {
    try {
      const res = await api(`/galleries/${id}`, { auth: false });
      setSelectedGallery(res.data?.gallery || null);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleAuth = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const endpoint = mode === 'register' ? '/auth/register' : '/auth/login';
      const payload = mode === 'register'
        ? { name: form.name, email: form.email, password: form.password }
        : { email: form.email, password: form.password };
      const res = await api(endpoint, { method: 'POST', body: payload, auth: false });
      localStorage.setItem('token', res.data.token);
      setToken(res.data.token);
      setUser(res.data.user);
      setForm({ name: '', email: '', password: '' });
      await loadMyGalleries();
      setMessage(mode === 'register' ? 'Usuario creado correctamente' : 'Sesión iniciada');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateGallery = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const res = await api('/galleries', { method: 'POST', body: galleryForm });
      setGalleryForm({ title: '', description: '', visibility: 'private' });
      await loadMyGalleries();
      setMessage('Galería creada correctamente');
      setSelectedGallery(res.data.gallery);
    } catch (e) {
      setError(e.message);
    }
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      const formData = new FormData();
      formData.append('title', photoForm.title);
      formData.append('description', photoForm.description);
      if (photoForm.imageUrl) formData.append('imageUrl', photoForm.imageUrl);
      if (photoForm.image) formData.append('image', photoForm.image);

      const response = await fetch(`${API_URL}/galleries/${photoForm.galleryId}/photos`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'No se pudo subir la foto');
      setPhotoForm({ galleryId: photoForm.galleryId, title: '', description: '', imageUrl: '', image: null });
      await loadMyGalleries();
      setMessage('Foto agregada correctamente');
    } catch (e) {
      setError(e.message);
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
    setMyGalleries([]);
    setSelectedGallery(null);
    setMessage('Sesión cerrada');
  };

  const isLogged = Boolean(token);

  if (loading) return <div className="container"><p>Cargando...</p></div>;

  return (
    <main className="container">
      <h1>Galería de fotos</h1>
      <p className="small">Frontend simple para probar el backend con autenticación, galerías y fotos.</p>

      {message ? <div className="card mt"><strong>{message}</strong></div> : null}
      {error ? <div className="card mt" style={{ border: '1px solid #fecaca', background: '#fef2f2' }}><strong>{error}</strong></div> : null}

      {!isLogged ? (
        <section className="card mt">
          <div className="auth-switch">
            <button className={mode === 'login' ? 'active' : ''} onClick={() => setMode('login')}>Iniciar sesión</button>
            <button className={mode === 'register' ? 'active' : ''} onClick={() => setMode('register')}>Registrarse</button>
          </div>
          <form className="form" onSubmit={handleAuth}>
            {mode === 'register' ? (
              <input placeholder="Nombre" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            ) : null}
            <input type="email" placeholder="Correo" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required />
            <input type="password" placeholder="Contraseña" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required />
            <button type="submit">{mode === 'register' ? 'Crear cuenta' : 'Entrar'}</button>
          </form>
        </section>
      ) : (
        <section className="card mt">
          <div className="row">
            <h2 style={{ margin: 0 }}>Hola, {user?.name || 'usuario'}</h2>
            <button className="secondary" onClick={logout}>Cerrar sesión</button>
          </div>
        </section>
      )}

      <section className="grid grid-2 mt">
        <div className="card">
          <h2>Galerías públicas</h2>
          <div className="gallery-list">
            {publicGalleries.map((gallery) => (
              <div key={gallery.id} className="gallery-item">
                <strong>{gallery.title}</strong>
                <p className="small">{gallery.description}</p>
                <p className="small">Visibilidad: {gallery.visibility}</p>
                <button onClick={() => openGallery(gallery.id)}>Ver detalle</button>
              </div>
            ))}
          </div>
        </div>

        {isLogged ? (
          <div className="card">
            <h2>Crear galería</h2>
            <form className="form" onSubmit={handleCreateGallery}>
              <input placeholder="Título" value={galleryForm.title} onChange={(e) => setGalleryForm({ ...galleryForm, title: e.target.value })} required />
              <textarea placeholder="Descripción" value={galleryForm.description} onChange={(e) => setGalleryForm({ ...galleryForm, description: e.target.value })} />
              <select value={galleryForm.visibility} onChange={(e) => setGalleryForm({ ...galleryForm, visibility: e.target.value })}>
                <option value="private">Privada</option>
                <option value="public">Pública</option>
              </select>
              <button type="submit">Guardar galería</button>
            </form>
          </div>
        ) : null}
      </section>

      {isLogged ? (
        <section className="grid grid-2 mt">
          <div className="card">
            <h2>Mis galerías</h2>
            <div className="gallery-list">
              {myGalleries.map((gallery) => (
                <div key={gallery.id} className="gallery-item">
                  <strong>{gallery.title}</strong>
                  <p className="small">{gallery.description}</p>
                  <p className="small">Fotos: {gallery.photos?.length || 0}</p>
                  <button onClick={() => openGallery(gallery.id)}>Ver detalle</button>
                </div>
              ))}
            </div>
          </div>

          <div className="card">
            <h2>Agregar foto</h2>
            <form className="form" onSubmit={handleAddPhoto}>
              <select value={photoForm.galleryId} onChange={(e) => setPhotoForm({ ...photoForm, galleryId: e.target.value })}>
                {myGalleries.map((gallery) => (
                  <option key={gallery.id} value={gallery.id}>{gallery.title}</option>
                ))}
              </select>
              <input placeholder="Título de la foto" value={photoForm.title} onChange={(e) => setPhotoForm({ ...photoForm, title: e.target.value })} required />
              <textarea placeholder="Descripción" value={photoForm.description} onChange={(e) => setPhotoForm({ ...photoForm, description: e.target.value })} />
              <input placeholder="URL de imagen (opcional)" value={photoForm.imageUrl} onChange={(e) => setPhotoForm({ ...photoForm, imageUrl: e.target.value })} />
              <input type="file" accept="image/*" onChange={(e) => setPhotoForm({ ...photoForm, image: e.target.files?.[0] || null })} />
              <button type="submit">Subir foto</button>
            </form>
          </div>
        </section>
      ) : null}

      {selectedGallery ? (
        <section className="card mt">
          <h2>{selectedGallery.title}</h2>
          <p>{selectedGallery.description}</p>
          <p className="small">Visibilidad: {selectedGallery.visibility}</p>
          <div className="photo-grid">
            {(selectedGallery.photos || []).map((photo) => (
              <div key={photo.id} className="photo-card">
                <img src={photo.imageUrl} alt={photo.title} />
                <strong>{photo.title}</strong>
                <p className="small">{photo.description}</p>
              </div>
            ))}
          </div>
        </section>
      ) : null}
    </main>
  );
}
