import React, { useState } from 'react';
import { Plus, Pencil, Trash2, X, Upload, Search } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { Category, Product } from '../types/commerce';
import { SafeImage } from '../components/SafeImage';
import { formatIDR, readFileAsDataURL } from '../utils/format';

export const ProductsManagementPage: React.FC = () => {
  const { db, currentUser, saveProduct, deleteProduct, saveCategory, deleteCategory } = useStore();
  const [tab, setTab] = useState<'products' | 'categories'>('products');
  const [query, setQuery] = useState('');

  // Product Form Modal State
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [categoryId, setCategoryId] = useState(db.categories[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [keyIngredients, setKeyIngredients] = useState('');
  const [volume, setVolume] = useState('30 ml');
  const [images, setImages] = useState<string[]>([]);
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [normalPrice, setNormalPrice] = useState(200000);
  const [resellerPrice, setResellerPrice] = useState(150000);
  const [discountPrice, setDiscountPrice] = useState<string>('');
  const [costPrice, setCostPrice] = useState(90000);
  const [stock, setStock] = useState(25);
  const [status, setStatus] = useState<'active' | 'inactive'>('active');
  const [isFeatured, setIsFeatured] = useState(true);
  const [isNewest, setIsNewest] = useState(true);
  const [whatsappUrl, setWhatsappUrl] = useState('');
  const [tiktokShopUrl, setTiktokShopUrl] = useState('');
  const [shopeeUrl, setShopeeUrl] = useState('');

  // Category Form State
  const [catEditId, setCatEditId] = useState<string | undefined>(undefined);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<Category['icon']>('Sparkles');
  const [catDesc, setCatDesc] = useState('');

  const canSeeCost = currentUser?.role === 'owner' || currentUser?.role === 'developer';

  const openNewProduct = () => {
    setEditingId(undefined);
    setSku(`LUM-${Math.floor(100 + Math.random() * 900)}`);
    setName('');
    setCategoryId(db.categories[0]?.id ?? '');
    setDescription('');
    setKeyIngredients('');
    setVolume('30 ml');
    setImages([]);
    setNormalPrice(200000);
    setResellerPrice(150000);
    setDiscountPrice('');
    setCostPrice(90000);
    setStock(20);
    setStatus('active');
    setIsFeatured(false);
    setIsNewest(true);
    setWhatsappUrl('');
    setTiktokShopUrl('');
    setShopeeUrl('');
    setModalOpen(true);
  };

  const openEditProduct = (p: Product) => {
    setEditingId(p.id);
    setSku(p.sku);
    setName(p.name);
    setCategoryId(p.categoryId);
    setDescription(p.description);
    setKeyIngredients(p.keyIngredients);
    setVolume(p.volume);
    setImages(p.images);
    setNormalPrice(p.normalPrice);
    setResellerPrice(p.resellerPrice);
    setDiscountPrice(p.discountPrice ? String(p.discountPrice) : '');
    setCostPrice(p.costPrice);
    setStock(p.stock);
    setStatus(p.status);
    setIsFeatured(p.isFeatured);
    setIsNewest(p.isNewest);
    setWhatsappUrl(p.whatsappUrl ?? '');
    setTiktokShopUrl(p.tiktokShopUrl ?? '');
    setShopeeUrl(p.shopeeUrl ?? '');
    setModalOpen(true);
  };

  const handleMultiPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const loaded: string[] = [];
    for (let i = 0; i < Math.min(files.length, 4); i++) {
      const dataUrl = await readFileAsDataURL(files[i]);
      loaded.push(dataUrl);
    }
    setImages((prev) => [...prev, ...loaded]);
    e.target.value = '';
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !sku.trim()) return;
    const parsedDiscount = discountPrice.trim() ? Number(discountPrice) : undefined;
    saveProduct({
      id: editingId,
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      categoryId,
      description: description.trim(),
      keyIngredients: keyIngredients.trim() || 'Formulasi Botanikal Lumina',
      volume: volume.trim() || '30 ml',
      images: images.length > 0 ? images : [db.products[0]?.images[0] ?? ''],
      normalPrice: Number(normalPrice),
      resellerPrice: Number(resellerPrice),
      discountPrice: parsedDiscount && parsedDiscount > 0 ? parsedDiscount : undefined,
      costPrice: Number(costPrice),
      stock: Number(stock),
      status,
      isFeatured,
      isNewest,
      whatsappUrl: whatsappUrl.trim(),
      tiktokShopUrl: tiktokShopUrl.trim(),
      shopeeUrl: shopeeUrl.trim(),
    });
    setModalOpen(false);
  };

  const handleSaveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) return;
    saveCategory({
      id: catEditId,
      name: catName.trim(),
      slug: catName.trim().toLowerCase().replace(/\s+/g, '-'),
      icon: catIcon,
      description: catDesc.trim(),
      active: true,
    });
    setCatEditId(undefined);
    setCatName('');
    setCatDesc('');
  };

  const filteredProducts = db.products.filter(
    (p) =>
      !query.trim() ||
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.sku.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
            Manajemen Produk &amp; Kategori
          </h1>
          <p className="text-sm text-[#7C6A60] mt-1">
            Atur katalog, harga normal, harga reseller, stok, dan kategori produk.
          </p>
        </div>
        {tab === 'products' && (
          <button
            type="button"
            onClick={openNewProduct}
            className="min-h-[44px] px-4 rounded-xl bg-[#E87932] text-white text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#CC6322] self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Produk</span>
          </button>
        )}
      </div>

      {/* Tab Switcher */}
      <div className="inline-flex p-1 rounded-xl bg-[#FFF8F2] border border-[#EFE3D8]">
        <button
          type="button"
          onClick={() => setTab('products')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] transition ${
            tab === 'products' ? 'bg-[#352A25] text-[#FFFCF9]' : 'text-[#7C6A60]'
          }`}
        >
          Produk ({db.products.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('categories')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold min-h-[38px] transition ${
            tab === 'categories' ? 'bg-[#352A25] text-[#FFFCF9]' : 'text-[#7C6A60]'
          }`}
        >
          Kategori ({db.categories.length})
        </button>
      </div>

      {tab === 'products' ? (
        <div className="space-y-4">
          <div className="relative max-w-md">
            <Search className="w-4 h-4 text-[#7C6A60] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama produk atau SKU..."
              className="w-full min-h-[44px] pl-10 pr-4 rounded-xl bg-[#FFF8F2] border border-[#EFE3D8] text-sm"
            />
          </div>

          <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#EFE3D8] text-[#7C6A60]">
                    <th className="py-3 px-4 font-medium">Produk</th>
                    <th className="py-3 px-4 font-medium text-right">Harga Normal</th>
                    <th className="py-3 px-4 font-medium text-right">Harga Reseller</th>
                    {canSeeCost && <th className="py-3 px-4 font-medium text-right">Modal</th>}
                    <th className="py-3 px-4 font-medium text-right">Stok</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE3D8] bg-[#FFFCF9]">
                  {filteredProducts.map((p) => {
                    const cat = db.categories.find((c) => c.id === p.categoryId);
                    const low = p.stock <= db.settings.lowStockThreshold;
                    return (
                      <tr key={p.id}>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <div className="w-11 h-11 rounded-xl overflow-hidden bg-[#F8E5D9]/50 shrink-0">
                              <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                            </div>
                            <div className="min-w-0">
                              <p className="font-semibold text-[#352A25] truncate max-w-[220px]">{p.name}</p>
                              <p className="text-[11px] text-[#7C6A60]">
                                {p.sku} · {cat?.name ?? 'Umum'}
                                {p.isFeatured ? ' · Unggulan' : ''}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                          {formatIDR(p.normalPrice)}
                          {p.discountPrice ? (
                            <span className="block text-[10px] text-[#E87932]">
                              Diskon {formatIDR(p.discountPrice)}
                            </span>
                          ) : null}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-[#2F7D57] tabular-nums whitespace-nowrap">
                          {formatIDR(p.resellerPrice)}
                        </td>
                        {canSeeCost && (
                          <td className="py-3 px-4 text-right font-mono text-[#7C6A60] tabular-nums whitespace-nowrap">
                            {formatIDR(p.costPrice)}
                          </td>
                        )}
                        <td
                          className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                            low ? 'text-[#C53D3D]' : 'text-[#352A25]'
                          }`}
                        >
                          {p.stock}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={p.status === 'active' ? 'text-[#2F7D57] font-medium' : 'text-[#7C6A60]'}>
                            {p.status === 'active' ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditProduct(p)}
                              className="w-9 h-9 rounded-lg hover:bg-[#FFF8F2] inline-flex items-center justify-center text-[#352A25]"
                              aria-label="Edit produk"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => deleteProduct(p.id)}
                              className="w-9 h-9 rounded-lg hover:bg-[#FDECEC] inline-flex items-center justify-center text-[#C53D3D]"
                              aria-label="Hapus produk"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
          <form
            onSubmit={handleSaveCategory}
            className="md:col-span-5 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] p-5 space-y-3.5"
          >
            <h2 className="font-editorial text-lg font-semibold text-[#352A25]">
              {catEditId ? 'Edit Kategori' : 'Tambah Kategori Baru'}
            </h2>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Nama Kategori</label>
              <input
                type="text"
                value={catName}
                onChange={(e) => setCatName(e.target.value)}
                placeholder="Contoh: Sunscreen"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Ikon</label>
              <select
                value={catIcon}
                onChange={(e) => setCatIcon(e.target.value as Category['icon'])}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              >
                <option value="Sparkles">Sparkles</option>
                <option value="Droplets">Droplets</option>
                <option value="Sun">Sun</option>
                <option value="Heart">Heart</option>
                <option value="Flower2">Flower</option>
                <option value="Gift">Gift</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Deskripsi</label>
              <textarea
                rows={2}
                value={catDesc}
                onChange={(e) => setCatDesc(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
              >
                {catEditId ? 'Simpan Perubahan' : 'Simpan Kategori'}
              </button>
              {catEditId && (
                <button
                  type="button"
                  onClick={() => {
                    setCatEditId(undefined);
                    setCatName('');
                    setCatDesc('');
                  }}
                  className="px-4 min-h-[44px] rounded-xl border border-[#E7D6C8] text-xs font-medium"
                >
                  Batal
                </button>
              )}
            </div>
          </form>

          <div className="md:col-span-7 rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] divide-y divide-[#EFE3D8] overflow-hidden">
            {db.categories.map((c) => (
              <div key={c.id} className="p-4 bg-[#FFFCF9] flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-[#352A25]">{c.name}</p>
                  <p className="text-xs text-[#7C6A60] truncate">{c.description || c.slug}</p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setCatEditId(c.id);
                      setCatName(c.name);
                      setCatIcon(c.icon);
                      setCatDesc(c.description);
                    }}
                    className="w-9 h-9 rounded-lg hover:bg-[#FFF8F2] flex items-center justify-center"
                    aria-label="Edit kategori"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCategory(c.id)}
                    className="w-9 h-9 rounded-lg hover:bg-[#FDECEC] text-[#C53D3D] flex items-center justify-center"
                    aria-label="Hapus kategori"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Product Create / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-[#352A25]/45 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <form
            onSubmit={handleSaveProduct}
            className="w-full max-w-2xl rounded-3xl bg-[#FFFCF9] border border-[#EFE3D8] p-6 space-y-4 my-auto max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between border-b border-[#EFE3D8] pb-3">
              <h2 className="font-editorial text-xl font-semibold text-[#352A25]">
                {editingId ? 'Edit Produk' : 'Tambah Produk Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-[#FFF8F2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Nama Produk *</label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">SKU Produk *</label>
                <input
                  type="text"
                  value={sku}
                  onChange={(e) => setSku(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Kategori</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm"
                >
                  {db.categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Ukuran / Volume</label>
                <input
                  type="text"
                  value={volume}
                  onChange={(e) => setVolume(e.target.value)}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Harga Normal</label>
                <input
                  type="number"
                  min={0}
                  value={normalPrice}
                  onChange={(e) => setNormalPrice(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Harga Reseller</label>
                <input
                  type="number"
                  min={0}
                  value={resellerPrice}
                  onChange={(e) => setResellerPrice(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Harga Diskon</label>
                <input
                  type="number"
                  min={0}
                  value={discountPrice}
                  onChange={(e) => setDiscountPrice(e.target.value)}
                  placeholder="Opsional"
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#5A4941] mb-1">Stok</label>
                <input
                  type="number"
                  min={0}
                  value={stock}
                  onChange={(e) => setStock(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                  required
                />
              </div>
            </div>

            {canSeeCost && (
              <div className="max-w-xs">
                <label className="block text-xs font-medium text-[#5A4941] mb-1">
                  Harga Modal / COGS (Khusus Owner &amp; Developer)
                </label>
                <input
                  type="number"
                  min={0}
                  value={costPrice}
                  onChange={(e) => setCostPrice(Number(e.target.value))}
                  className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm font-mono"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Deskripsi Produk</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#5A4941] mb-1">Kandungan Utama</label>
              <input
                type="text"
                value={keyIngredients}
                onChange={(e) => setKeyIngredients(e.target.value)}
                placeholder="Niacinamide, Ceramide, Ekstrak Chamomile"
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-sm"
              />
            </div>

            {/* Multi-photo upload */}
            <div className="space-y-2">
              <label className="block text-xs font-medium text-[#5A4941]">Foto Produk (Multi-Foto)</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-xs font-medium text-[#352A25] cursor-pointer hover:bg-[#F8E5D9] min-h-[40px]">
                  <Upload className="w-4 h-4 text-[#E87932]" />
                  <span>Unggah Foto</span>
                  <input type="file" accept="image/*" multiple onChange={handleMultiPhotoUpload} className="hidden" />
                </label>
                <input
                  type="url"
                  value={imageUrlInput}
                  onChange={(e) => setImageUrlInput(e.target.value)}
                  placeholder="Atau tempel URL foto lalu klik Tambah"
                  className="flex-1 min-w-[180px] min-h-[40px] px-3 rounded-xl bg-[#FFF8F2] border border-[#E7D6C8] text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (imageUrlInput.trim()) {
                      setImages((prev) => [...prev, imageUrlInput.trim()]);
                      setImageUrlInput('');
                    }
                  }}
                  className="px-3 min-h-[40px] rounded-xl bg-[#352A25] text-white text-xs font-medium"
                >
                  Tambah
                </button>
              </div>
              {images.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {images.map((img, i) => (
                    <div key={`${img.slice(0, 20)}-${i}`} className="relative w-16 h-16 rounded-xl overflow-hidden border border-[#EFE3D8]">
                      <SafeImage src={img} alt={`Foto ${i + 1}`} className="w-full h-full object-cover" />
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, idx) => idx !== i))}
                        className="absolute top-0.5 right-0.5 w-5 h-5 rounded-full bg-[#352A25]/80 text-white flex items-center justify-center"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tautan Order Eksternal (CTA Buttons) */}
            <div className="rounded-2xl bg-[#FFF8F2] border border-[#EFE3D8] p-4 space-y-3">
              <div>
                <p className="text-xs font-semibold text-[#352A25]">Link Order Eksternal (Tombol CTA Produk)</p>
                <p className="text-[11px] text-[#7C6A60] mt-0.5">
                  Opsional. Jika link WhatsApp dikosongkan, tombol otomatis mengarah ke nomor WhatsApp toko di pengaturan CMS.
                </p>
              </div>
              <div className="grid grid-cols-1 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Link Order WhatsApp</label>
                  <input
                    type="url"
                    value={whatsappUrl}
                    onChange={(e) => setWhatsappUrl(e.target.value)}
                    placeholder="https://wa.me/62812xxxxxxxx?text=..."
                    className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Link TikTok Shop</label>
                    <input
                      type="url"
                      value={tiktokShopUrl}
                      onChange={(e) => setTiktokShopUrl(e.target.value)}
                      placeholder="https://vt.tiktok.com/..."
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-[#5A4941] mb-1">Link Shopee</label>
                    <input
                      type="url"
                      value={shopeeUrl}
                      onChange={(e) => setShopeeUrl(e.target.value)}
                      placeholder="https://shopee.co.id/..."
                      className="w-full min-h-[40px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={status === 'active'}
                  onChange={(e) => setStatus(e.target.checked ? 'active' : 'inactive')}
                  className="accent-[#E87932]"
                />
                <span>Produk Aktif</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="accent-[#E87932]"
                />
                <span>Produk Unggulan</span>
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewest}
                  onChange={(e) => setIsNewest(e.target.checked)}
                  className="accent-[#E87932]"
                />
                <span>Produk Terbaru</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#EFE3D8]">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 min-h-[44px] rounded-xl border border-[#E7D6C8] text-sm font-medium text-[#5A4941]"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 min-h-[44px] rounded-xl bg-[#E87932] text-white text-sm font-semibold hover:bg-[#CC6322]"
              >
                Simpan Produk
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
