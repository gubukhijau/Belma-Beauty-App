import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Send,
  Image as ImageIcon,
  ShoppingBag,
  Check,
  CheckCheck,
  Search,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatIDR, formatTimeOnly, getRoleLabel, readFileAsDataURL } from '../utils/format';
import { SafeImage } from '../components/SafeImage';

export const ChatPage: React.FC = () => {
  const { db, currentUser, can, sendChatMessage, markConversationRead } = useStore();
  const isStaff = can('manage_chat');

  const visibleConversations = useMemo(() => {
    const list = isStaff
      ? db.conversations
      : db.conversations.filter((c) => c.participantId === currentUser?.id);
    return [...list].sort((a, b) => b.lastMessageAt.localeCompare(a.lastMessageAt));
  }, [db.conversations, isStaff, currentUser?.id]);

  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    visibleConversations[0]?.id ?? null
  );
  const [searchConv, setSearchConv] = useState('');
  const [text, setText] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | undefined>(undefined);
  const [showProductPicker, setShowProductPicker] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const activeConvId = isStaff
    ? selectedConvId ?? visibleConversations[0]?.id ?? null
    : visibleConversations[0]?.id ?? (currentUser ? `conv-${currentUser.id}` : null);

  const activeConv = visibleConversations.find((c) => c.id === activeConvId) ?? null;

  const threadMessages = useMemo(
    () => db.messages.filter((m) => m.conversationId === activeConvId),
    [db.messages, activeConvId]
  );

  useEffect(() => {
    if (activeConvId) {
      markConversationRead(activeConvId);
    }
  }, [activeConvId, threadMessages.length, markConversationRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMessages.length]);

  const handleImagePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = await readFileAsDataURL(file);
    setAttachedImage(url);
    e.target.value = '';
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() && !attachedImage) return;
    const msgText = text;
    const msgImg = attachedImage;
    setText('');
    setAttachedImage(undefined);
    const id = await sendChatMessage({
      conversationId: activeConvId ?? undefined,
      text: msgText,
      imageUrl: msgImg,
    });
    if (id && !selectedConvId) setSelectedConvId(id);
  };

  const handleSendProduct = async (productId: string) => {
    const prod = db.products.find((p) => p.id === productId);
    if (!prod || !activeConvId) return;
    await sendChatMessage({
      conversationId: activeConvId,
      text: `Berikut informasi produk ${prod.name} (${formatIDR(prod.normalPrice)}).`,
      productId: prod.id,
    });
    setShowProductPicker(false);
  };

  const filteredConvs = visibleConversations.filter(
    (c) =>
      !searchConv.trim() ||
      c.participantName.toLowerCase().includes(searchConv.toLowerCase()) ||
      c.lastMessage.toLowerCase().includes(searchConv.toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-editorial text-2xl md:text-3xl font-semibold text-[#352A25]">
          {isStaff ? 'Manajemen Chat Pelanggan' : 'Chat Admin Lumina'}
        </h1>
        <p className="text-sm text-[#7C6A60] mt-0.5">
          {isStaff
            ? 'Kelola percakapan pelanggan dan reseller secara langsung, kirim gambar atau kartu produk.'
            : 'Tanyakan ketersediaan stok, konsultasi kulit, atau status pesanan Anda.'}
        </p>
      </div>

      <div className="rounded-3xl bg-[#FFF8F2] border border-[#EFE3D8] overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] max-h-[680px]">
        {/* Conversation List (Staff sees all, Buyer sees compact info sidebar on tablet) */}
        {isStaff && (
          <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-[#EFE3D8] flex flex-col bg-[#FFF8F2]">
            <div className="p-3 border-b border-[#EFE3D8]">
              <div className="relative">
                <Search className="w-4 h-4 text-[#7C6A60] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={searchConv}
                  onChange={(e) => setSearchConv(e.target.value)}
                  placeholder="Cari percakapan..."
                  className="w-full min-h-[40px] pl-9 pr-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs"
                />
              </div>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-[#EFE3D8]">
              {filteredConvs.length === 0 ? (
                <p className="p-6 text-center text-xs text-[#7C6A60]">Belum ada percakapan.</p>
              ) : (
                filteredConvs.map((c) => {
                  const active = c.id === activeConvId;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setSelectedConvId(c.id)}
                      className={`w-full text-left p-3.5 transition flex items-start justify-between gap-2 ${
                        active ? 'bg-[#F8E5D9]/70' : 'bg-[#FFFCF9] hover:bg-[#FFF8F2]'
                      }`}
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#352A25] truncate">
                          {c.participantName}
                          <span className="font-normal text-[#7C6A60]">
                            {' '}· {getRoleLabel(c.participantRole)}
                          </span>
                        </p>
                        <p className="text-[11px] text-[#7C6A60] truncate mt-0.5">{c.lastMessage}</p>
                      </div>
                      <div className="flex flex-col items-end shrink-0 gap-1">
                        <span className="text-[10px] font-mono text-[#7C6A60]">
                          {formatTimeOnly(c.lastMessageAt)}
                        </span>
                        {c.unreadForAdmin > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#E87932] text-[10px] font-mono font-bold text-white flex items-center justify-center">
                            {c.unreadForAdmin}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Active Chat Thread */}
        <div className={`${isStaff ? 'md:col-span-8' : 'md:col-span-12'} flex flex-col bg-[#FFFCF9]`}>
          {/* Thread Header */}
          <div className="px-4 py-3.5 border-b border-[#EFE3D8] bg-[#FFF8F2] flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-semibold text-[#352A25]">
                {isStaff
                  ? activeConv
                    ? `${activeConv.participantName} (${getRoleLabel(activeConv.participantRole)})`
                    : 'Pilih Percakapan'
                  : `Admin ${db.settings.storeName}`}
              </p>
              <p className="text-[11px] text-[#7C6A60]">
                {isStaff && activeConv
                  ? `WhatsApp ${activeConv.participantWhatsapp}`
                  : 'Respon cepat setiap hari pukul 08.00 – 21.00 WIB'}
              </p>
            </div>
            {isStaff && activeConv && (
              <button
                type="button"
                onClick={() => setShowProductPicker((v) => !v)}
                className="min-h-[36px] px-3 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-xs font-medium text-[#352A25] inline-flex items-center gap-1.5 hover:bg-[#F8E5D9]"
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#E87932]" />
                <span>Kirim Produk</span>
              </button>
            )}
          </div>

          {/* Product Picker Bar (Admin only) */}
          {showProductPicker && isStaff && (
            <div className="p-3 border-b border-[#EFE3D8] bg-[#FFF8F2] flex items-center gap-2 overflow-x-auto no-scrollbar">
              {db.products
                .filter((p) => p.status === 'active')
                .map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleSendProduct(p.id)}
                    className="flex items-center gap-2 p-2 rounded-xl bg-[#FFFCF9] border border-[#EFE3D8] hover:border-[#E87932] shrink-0 text-left"
                  >
                    <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0">
                      <SafeImage src={p.images[0]} alt={p.name} className="w-full h-full object-cover" />
                    </div>
                    <div className="max-w-[140px]">
                      <p className="text-[11px] font-semibold text-[#352A25] truncate">{p.name}</p>
                      <p className="text-[10px] font-mono text-[#E87932]">{formatIDR(p.normalPrice)}</p>
                    </div>
                  </button>
                ))}
            </div>
          )}

          {/* Message List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {threadMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center py-12 text-[#7C6A60]">
                <p className="text-sm font-medium text-[#352A25]">Mulai percakapan Anda</p>
                <p className="text-xs mt-1">Kirim pesan teks atau foto untuk memulai konsultasi.</p>
              </div>
            ) : (
              threadMessages.map((msg) => {
                const mine = msg.senderId === currentUser?.id;
                const linkedProduct = msg.productId
                  ? db.products.find((p) => p.id === msg.productId)
                  : undefined;

                return (
                  <div key={msg.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[82%] sm:max-w-[70%] rounded-2xl p-3 space-y-2 ${
                        mine
                          ? 'bg-[#352A25] text-[#FFFCF9] rounded-br-sm'
                          : 'bg-[#FFF8F2] border border-[#EFE3D8] text-[#352A25] rounded-bl-sm'
                      }`}
                    >
                      {!mine && (
                        <p className="text-[10px] font-semibold text-[#E87932]">
                          {msg.senderName} · {getRoleLabel(msg.senderRole)}
                        </p>
                      )}

                      {msg.imageUrl && (
                        <div className="rounded-xl overflow-hidden max-w-[240px]">
                          <SafeImage src={msg.imageUrl} alt="Lampiran chat" className="w-full h-auto object-cover" />
                        </div>
                      )}

                      {linkedProduct && (
                        <Link
                          to={`/product/${linkedProduct.id}`}
                          className="flex items-center gap-2.5 p-2 rounded-xl bg-[#FFFCF9] text-[#352A25] border border-[#EFE3D8]"
                        >
                          <div className="w-11 h-11 rounded-lg overflow-hidden shrink-0">
                            <SafeImage src={linkedProduct.images[0]} alt={linkedProduct.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold truncate">{linkedProduct.name}</p>
                            <p className="text-[11px] font-mono text-[#E87932]">
                              {formatIDR(
                                currentUser?.role === 'reseller'
                                  ? linkedProduct.resellerPrice
                                  : linkedProduct.normalPrice
                              )}
                            </p>
                          </div>
                        </Link>
                      )}

                      {msg.text && <p className="text-xs sm:text-sm leading-relaxed">{msg.text}</p>}

                      <div
                        className={`flex items-center justify-end gap-1 text-[10px] font-mono ${
                          mine ? 'text-[#F8E5D9]/75' : 'text-[#7C6A60]'
                        }`}
                      >
                        <span>{formatTimeOnly(msg.createdAt)}</span>
                        {mine && (
                          msg.isRead ? (
                            <CheckCheck className="w-3.5 h-3.5 text-[#F8E5D9]" />
                          ) : (
                            <Check className="w-3.5 h-3.5" />
                          )
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={bottomRef} />
          </div>

          {/* Attached Image Preview */}
          {attachedImage && (
            <div className="px-4 py-2 border-t border-[#EFE3D8] bg-[#FFF8F2] flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl overflow-hidden border border-[#E7D6C8]">
                <SafeImage src={attachedImage} alt="Preview" className="w-full h-full object-cover" />
              </div>
              <span className="text-xs text-[#5A4941] flex-1">Gambar siap dikirim</span>
              <button
                type="button"
                onClick={() => setAttachedImage(undefined)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-[#7C6A60] hover:bg-[#F8E5D9]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Composer */}
          <form
            onSubmit={handleSend}
            className="p-3 border-t border-[#EFE3D8] bg-[#FFF8F2] flex items-center gap-2"
          >
            <label className="w-11 h-11 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] flex items-center justify-center text-[#5A4941] hover:text-[#E87932] cursor-pointer shrink-0">
              <ImageIcon className="w-4 h-4" />
              <input type="file" accept="image/*" onChange={handleImagePick} className="hidden" />
            </label>
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder={isStaff && !activeConv ? 'Pilih percakapan dahulu...' : 'Tulis pesan Anda...'}
              disabled={isStaff && !activeConv}
              className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#FFFCF9] border border-[#E7D6C8] text-sm focus:outline-none focus:border-[#E87932]"
            />
            <button
              type="submit"
              disabled={(isStaff && !activeConv) || (!text.trim() && !attachedImage)}
              className="w-11 h-11 rounded-xl bg-[#E87932] text-white flex items-center justify-center hover:bg-[#CC6322] disabled:opacity-40 shrink-0"
              aria-label="Kirim pesan"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
