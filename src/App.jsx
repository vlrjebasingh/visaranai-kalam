\
import React, { useRef, useState, useEffect } from 'react'
import html2canvas from 'html2canvas'
import jsPDF from 'jspdf'

export default function App() {
  const posterRef = useRef(null)
  const [logoFile, setLogoFile] = useState(null)
  const [logoScale, setLogoScale] = useState(1)
  const [images, setImages] = useState([])
  const [mainImageIndex, setMainImageIndex] = useState(0)
  const [headline, setHeadline] = useState('தலைப்பு இங்கு...\\nHeadline here...')
  const [content, setContent] = useState('செய்தி உள்ளடக்கம் இங்கு...\\nNews content here...')
  const [locationName, setLocationName] = useState('விசாரணை களம்')
  const [dateText, setDateText] = useState(new Date().toLocaleDateString())
  const [adFile, setAdFile] = useState(null)
  const [headlineFontFamily, setHeadlineFontFamily] = useState('serif')
  const [bodyFontFamily, setBodyFontFamily] = useState('sans-serif')
  const [uploadedFonts, setUploadedFonts] = useState([])
  const [highlightWords, setHighlightWords] = useState('')
  const [highlightColor, setHighlightColor] = useState('#FFEB3B')
  const [removeShadow, setRemoveShadow] = useState(true)
  const [headlineGradientStart, setHeadlineGradientStart] = useState('#ff7a18')
  const [headlineGradientEnd, setHeadlineGradientEnd] = useState('#af002d')
  const [customGradient, setCustomGradient] = useState(true)
  const [backgroundImage, setBackgroundImage] = useState(null)
  const [backgroundColor, setBackgroundColor] = useState('#ffffff')
  const posterSize = { widthCm: 16, heightCm: 28 }
  const [dpi, setDpi] = useState(300)
  const STORAGE_KEY = 'tamil_news_poster_v1'

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      try {
        const data = JSON.parse(raw)
        setLogoFile(data.logoFile || null)
        setImages(data.images || [])
        setMainImageIndex(data.mainImageIndex || 0)
        setHeadline(data.headline || headline)
        setContent(data.content || content)
        setLocationName(data.locationName || locationName)
        setDateText(data.dateText || dateText)
        setAdFile(data.adFile || null)
        setHeadlineFontFamily(data.headlineFontFamily || headlineFontFamily)
        setBodyFontFamily(data.bodyFontFamily || bodyFontFamily)
        setUploadedFonts(data.uploadedFonts || [])
        setHighlightWords(data.highlightWords || '')
        setHighlightColor(data.highlightColor || highlightColor)
        setBackgroundImage(data.backgroundImage || null)
      } catch (e) {
        console.warn('Could not parse saved draft', e)
      }
    }
  }, [])

  function toDataURL(file) {
    return new Promise((res, rej) => {
      const reader = new FileReader()
      reader.onload = (e) => res(e.target.result)
      reader.onerror = rej
      reader.readAsDataURL(file)
    })
  }

  async function handleLogoUpload(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const url = await toDataURL(f)
    setLogoFile(url)
  }

  async function handleImageUpload(e) {
    const files = Array.from(e.target.files || [])
    const dataUrls = await Promise.all(files.map((f) => toDataURL(f)))
    setImages((prev) => [...prev, ...dataUrls])
  }

  async function handleAdUpload(e) {
    const f = e.target.files?.[0]
    if (!f) return
    const url = await toDataURL(f)
    setAdFile(url)
  }

  async function handleFontUpload(e, applyTo) {
    const f = e.target.files?.[0]
    if (!f) return
    const url = URL.createObjectURL(f)
    const family = `UploadedFont_${Date.now()}`.replace(/[^a-zA-Z0-9_]/g, '_')
    const styleEl = document.createElement('style')
    styleEl.innerHTML = `@font-face { font-family: '${family}'; src: url('${url}'); }`
    document.head.appendChild(styleEl)
    setUploadedFonts((u) => [...u, { name: f.name, family }])
    if (applyTo === 'headline') setHeadlineFontFamily(family)
    if (applyTo === 'body') setBodyFontFamily(family)
  }

  function applyHighlightToText(text) {
    if (!highlightWords.trim()) return text
    const words = highlightWords.split(',').map((w) => w.trim()).filter(Boolean)
    if (words.length === 0) return text
    const escaped = words.map((w) => w.replace(/[.*+?^${}()|[\\]\\\\]/g, '\\\\$&'))
    const regex = new RegExp(`(${escaped.join('|')})`, 'gi')
    const parts = text.split(regex)
    return parts.map((part, i) => {
      if (regex.test(part)) {
        return (
          <span key={i} style={{ background: highlightColor, padding: '0 2px', boxShadow: removeShadow ? 'none' : undefined }}>
            {part}
          </span>
        )
      }
      return <span key={i}>{part}</span>
    })
  }

  function saveDraft() {
    const payload = { logoFile, images, mainImageIndex, headline, content, locationName, dateText, adFile, headlineFontFamily, bodyFontFamily, uploadedFonts, highlightWords, highlightColor, backgroundImage }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    alert('Draft saved locally.')
  }

  function clearDraft() {
    localStorage.removeItem(STORAGE_KEY)
    alert('Draft cleared from local storage. Reload to reset in-memory state.')
  }

  async function exportAsImage(type = 'jpg') {
    if (!posterRef.current) return
    const widthIn = posterSize.widthCm / 2.54
    const heightIn = posterSize.heightCm / 2.54
    const targetW = Math.round(widthIn * dpi)
    const targetH = Math.round(heightIn * dpi)
    const scale = dpi / 96
    const canvas = await html2canvas(posterRef.current, { useCORS: true, scale, width: posterRef.current.offsetWidth, height: posterRef.current.offsetHeight })
    if (type === 'jpg') {
      const dataUrl = canvas.toDataURL('image/jpeg', 0.95)
      const link = document.createElement('a')
      link.href = dataUrl
      link.download = 'news_poster.jpg'
      link.click()
    } else if (type === 'pdf') {
      const pdf = new jsPDF({ unit: 'mm', format: [posterSize.widthCm * 10, posterSize.heightCm * 10] })
      const imgData = canvas.toDataURL('image/jpeg', 0.95)
      pdf.addImage(imgData, 'JPEG', 0, 0, posterSize.widthCm * 10, posterSize.heightCm * 10)
      pdf.save('news_poster.pdf')
    }
  }

  function shareToWhatsApp() {
    const text = `*${headline.split('\\n')[0] || headline}*\\n${locationName} — ${dateText}\\n\\n${content.substring(0, 200)}...`
    const encoded = encodeURIComponent(text)
    const url = `https://wa.me/?text=${encoded}`
    window.open(url, '_blank')
  }

  function removeImageAt(i) { setImages((prev) => prev.filter((_, idx) => idx !== i)); if (mainImageIndex >= images.length - 1) setMainImageIndex(0) }
  async function handleBackgroundUpload(e) { const f = e.target.files?.[0]; if (!f) return; const url = await toDataURL(f); setBackgroundImage(url) }

  return (
    <div className="p-4 flex flex-col md:flex-row gap-4">
      <div className="w-full md:w-1/3 space-y-3">
        <h2 className="text-lg font-semibold">Controls</h2>
        <label className="block"><div className="text-sm">Upload Logo (top-right)</div><input type="file" accept="image/*" onChange={handleLogoUpload} /><div className="flex items-center gap-2 mt-2"><label className="text-sm">Scale</label><input type="range" min="0.2" max="2" step="0.01" value={logoScale} onChange={(e) => setLogoScale(Number(e.target.value))} /></div></label>
        <label className="block"><div className="text-sm">Upload News Images (choose main image)</div><input type="file" accept="image/*" multiple onChange={handleImageUpload} /><div className="flex gap-2 overflow-auto mt-2">{images.map((src, i) => (<div key={i} className="relative border p-1"><img src={src} alt={`img-${i}`} className={`w-24 h-16 object-cover cursor-pointer ${i === mainImageIndex ? 'ring-2 ring-blue-500' : ''}`} onClick={() => setMainImageIndex(i)} /><button className="absolute top-0 right-0 bg-white text-xs" onClick={() => removeImageAt(i)}>x</button></div>))}</div></label>
