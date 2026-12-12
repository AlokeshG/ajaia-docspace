
import { useCallback, useEffect, useRef, useState } from 'react'
import { useEditor, EditorContent } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import Underline from '@tiptap/extension-underline'
import {
  FileText, Plus, Search, Upload, Share2, Trash2,
  Pencil, Bold, Italic, Underline as UnderlineIcon,
  List, ListOrdered, Heading1, Heading2, Save,
  Clock, Users, Menu, X, ChevronDown, FilePlus,
  Check, Cloud, LogOut
} from 'lucide-react'
import api, { setCurrentUser } from './services/api'

const DEFAULT_USERS = [
  'owner@docspace.com',
  'collaborator@docspace.com',
  'reviewer@docspace.com',
]

export default function App() {
  const [user, setUser] = useState(DEFAULT_USERS[0])
  const [documents, setDocuments] = useState([])
  const [selected, setSelected] = useState(null)
  const [content, setContent] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [shareEmail, setShareEmail] = useState('')
  const [shares, setShares] = useState([])
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [notice, setNotice] = useState('')
  const skipSave = useRef(true)
  const saveTimer = useRef(null)
  const fileRef = useRef(null)

  const notify = (message) => {
    setNotice(message)
    setTimeout(() => setNotice(''), 3000)
  }

  const loadDocuments = useCallback(async () => {
    setLoading(true)
    try {
      setCurrentUser(user)
      const response = await api.get('/documents')
      setDocuments(response.data)
    } catch (error) {
      notify(error.response?.data?.detail || 'Could not load documents')
    } finally {
      setLoading(false)
    }
  }, [user])

  useEffect(() => {
    setCurrentUser(user)
    setSelected(null)
    setContent('')
    loadDocuments()
  }, [user, loadDocuments])

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
    ],
    content: '',
    onUpdate: ({ editor }) => {
      setContent(editor.getHTML())
    },
    editorProps: {
      attributes: {
        class: 'document-content',
        spellcheck: 'true',
      },
    },
  })

  useEffect(() => {
    if (!editor || !selected) return
    skipSave.current = true
    const initialContent = selected.content || ''
    editor.commands.setContent(initialContent)
    setContent(initialContent)
  }, [editor, selected?.id])

  // Debounced autosave
  useEffect(() => {
    if (!selected || !editor) return
    
    if (content === (selected.content || '')) return
    
    if (skipSave.current) {
      skipSave.current = false
      return
    }

    clearTimeout(saveTimer.current)

    saveTimer.current = setTimeout(async () => {
      setSaving(true)
      try {
        const response = await api.put(`/documents/${selected.id}`, {
          content,
        })
        setSelected(previous =>
          previous?.id === selected.id
            ? { ...previous, ...response.data }
            : previous
        )
        setDocuments(previous =>
          previous.map(doc =>
            doc.id === selected.id
              ? { ...doc, ...response.data }
              : doc
          )
        )
      } catch (error) {
        notify(error.response?.data?.detail || 'Save failed')
      } finally {
        setSaving(false)
      }
    }, 900)

    return () => clearTimeout(saveTimer.current)
  }, [content, selected?.id, editor])

  const createDocument = async () => {
    try {
      const response = await api.post('/documents', {
        title: 'Untitled Document',
        content: '<h1>Untitled Document</h1><p>Start writing here...</p>',
      })
      await loadDocuments()
      setSelected(response.data)
      notify('Document created')
    } catch {
      notify('Unable to create document')
    }
  }

  const renameDocument = async () => {
    if (!selected) return
    const title = window.prompt('Enter document name:', selected.title)
    if (!title?.trim()) return

    try {
      const response = await api.put(`/documents/${selected.id}`, {
        title: title.trim(),
      })
      setSelected(previous => ({ ...previous, ...response.data }))
      await loadDocuments()
      notify('Document renamed')
    } catch {
      notify('Unable to rename document')
    }
  }

  const deleteDocument = async (doc) => {
    if (!window.confirm(`Delete "${doc.title}"?`)) return
    try {
      await api.delete(`/documents/${doc.id}`)
      if (selected?.id === doc.id) {
        setSelected(null)
        setContent('')
      }
      await loadDocuments()
      notify('Document deleted')
    } catch (error) {
      notify(error.response?.data?.detail || 'Unable to delete')
    }
  }

  const openDocument = async (doc) => {
    try {
      const response = await api.get(`/documents/${doc.id}`)
      setSelected(response.data)
    } catch {
      notify('Unable to open document')
    }
  }

  const uploadFile = async (event) => {
    const file = event.target.files?.[0]
    if (!file) return

    const data = new FormData()
    data.append('file', file)

    try {
      const response = await api.post('/upload', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      await loadDocuments()
      setSelected(response.data)
      notify('File imported successfully')
    } catch (error) {
      notify(error.response?.data?.detail || 'Upload failed')
    }

    event.target.value = ''
  }

  const openShare = async () => {
    if (!selected || !selected.is_owner) {
      notify('Only the owner can share this document')
      return
    }

    try {
      const response = await api.get(`/documents/${selected.id}/shares`)
      setShares(response.data)
      setShareOpen(true)
    } catch {
      notify('Unable to load sharing details')
    }
  }

  const shareDocument = async (event) => {
    event.preventDefault()
    if (!shareEmail.trim()) return

    try {
      await api.post(`/documents/${selected.id}/share`, {
        email: shareEmail.trim(),
      })
      const response = await api.get(`/documents/${selected.id}/shares`)
      setShares(response.data)
      setShareEmail('')
      notify('Document shared successfully')
    } catch (error) {
      notify(error.response?.data?.detail || 'Sharing failed')
    }
  }

  const owned = documents.filter(doc => doc.is_owner)
  const shared = documents.filter(doc => !doc.is_owner)
  const filtered = (list) =>
    list.filter(doc => doc.title.toLowerCase().includes(search.toLowerCase()))

  const command = (name, options) => {
    if (!editor) return
    const chain = editor.chain().focus()

    if (name === 'bold') chain.toggleBold().run()
    if (name === 'italic') chain.toggleItalic().run()
    if (name === 'underline') chain.toggleUnderline().run()
    if (name === 'h1') chain.toggleHeading({ level: 1 }).run()
    if (name === 'h2') chain.toggleHeading({ level: 2 }).run()
    if (name === 'bullet') chain.toggleBulletList().run()
    if (name === 'ordered') chain.toggleOrderedList().run()
    if (name === 'paragraph') chain.setParagraph().run()
  }

 


const ToolButton = ({ icon: Icon, action, active, label }) => (
  <button
    type="button"
    title={label}
    onMouseDown={(event) => {
      event.preventDefault()
      action()
    }}
    onClick={(event) => event.preventDefault()}
    className={`toolbar-btn ${active ? 'active' : ''}`}
  >
    <Icon size={17} />
  </button>
)



  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? '' : 'sidebar-hidden'}`}>
        <div className="brand">
          <div className="brand-icon"><FileText size={23}/></div>
          <span>DocSpace</span>
          <button className="mobile-close" onClick={() => setSidebarOpen(false)}>
            <X size={18}/>
          </button>
        </div>

        <button className="new-doc-btn" onClick={createDocument}>
          <Plus size={18}/> New document
        </button>

        <div className="sidebar-search">
          <Search size={16}/>
          <input
            placeholder="Search documents..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>

        <div className="nav-label">WORKSPACE</div>

        <div className="document-group">
          <div className="group-heading">
            <FileText size={16}/> My Documents
            <span>{owned.length}</span>
          </div>
          {loading && <p className="empty-text">Loading...</p>}
          {!loading && filtered(owned).map(doc => (
            <div
              key={doc.id}
              className={`doc-item ${selected?.id === doc.id ? 'selected' : ''}`}
              onClick={() => openDocument(doc)}
            >
              <FileText size={16}/>
              <span>{doc.title}</span>
              <button
                className="delete-icon"
                title="Delete document"
                onClick={e => {
                  e.stopPropagation()
                  deleteDocument(doc)
                }}
              >
                <Trash2 size={14}/>
              </button>
            </div>
          ))}
          {!loading && filtered(owned).length === 0 &&
            <p className="empty-text">No documents yet</p>}
        </div>

        <div className="document-group">
          <div className="group-heading">
            <Users size={16}/> Shared with me
            <span>{shared.length}</span>
          </div>
          {filtered(shared).map(doc => (
            <div
              key={doc.id}
              className={`doc-item ${selected?.id === doc.id ? 'selected' : ''}`}
              onClick={() => openDocument(doc)}
            >
              <Users size={16}/>
              <span>{doc.title}</span>
            </div>
          ))}
          {shared.length === 0 &&
            <p className="empty-text">No shared documents</p>}
        </div>

        <div className="sidebar-bottom">
          <div className="user-avatar">{user.charAt(0).toUpperCase()}</div>
          <div className="user-details">
            <strong>Demo User</strong>
            <span>{user}</span>
          </div>
          <LogOut size={17} className="logout-icon"/>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-btn menu-btn" onClick={() => setSidebarOpen(!sidebarOpen)}>
              <Menu size={20}/>
            </button>
            <span className="breadcrumb">Workspace</span>
            <span className="breadcrumb-divider">/</span>
            <span className="breadcrumb-current">
              {selected?.title || 'All Documents'}
            </span>
          </div>

          <div className="topbar-right">
            <div className="status">
              <span className={`status-dot ${saving ? 'saving' : ''}`}/>
              {saving ? 'Saving...' : 'All changes saved'}
            </div>
            <select
              value={user}
              onChange={e => setUser(e.target.value)}
              className="user-select"
              title="Switch demo account"
            >
              {DEFAULT_USERS.map(email =>
                <option key={email} value={email}>{email}</option>
              )}
            </select>
          </div>
        </header>

        {!selected ? (
          <section className="dashboard">
            <div className="welcome-row">
              <div>
                <p className="eyebrow">YOUR WORKSPACE</p>
                <h1>Good to see you again.</h1>
                <p className="welcome-subtitle">
                  Create, organize and collaborate on your documents.
                </p>
              </div>
              <button className="primary-btn" onClick={createDocument}>
                <Plus size={18}/> Create document
              </button>
            </div>

            <div className="stats-grid">
              <div className="stat-card">
                <div className="stat-icon blue"><FileText size={20}/></div>
                <div><strong>{owned.length}</strong><span>My documents</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-icon purple"><Users size={20}/></div>
                <div><strong>{shared.length}</strong><span>Shared with me</span></div>
              </div>
              <div className="stat-card">
                <div className="stat-icon green"><Cloud size={20}/></div>
                <div><strong>Active</strong><span>Cloud workspace</span></div>
              </div>
            </div>

            <div className="section-heading">
              <div>
                <h2>Recent documents</h2>
                <p>Your latest workspace activity</p>
              </div>
              <button className="text-btn" onClick={() => fileRef.current?.click()}>
                <Upload size={16}/> Import file
              </button>
            </div>

            <div className="documents-grid">
              {filtered([...owned, ...shared]).map(doc => (
                <div className="document-card" key={doc.id}>
                  <div className="card-top">
                    <div className="card-file-icon"><FileText size={23}/></div>
                    <span className={doc.is_owner ? 'owner-tag' : 'shared-tag'}>
                      {doc.is_owner ? 'Owned' : 'Shared'}
                    </span>
                  </div>
                  <h3>{doc.title}</h3>
                  <p>{doc.is_owner ? 'Created by you' : `Owner: ${doc.owner_email}`}</p>
                  <div className="card-footer">
                    <span><Clock size={13}/> {new Date(doc.updated_at).toLocaleDateString()}</span>
                    <button onClick={() => openDocument(doc)}>Open document →</button>
                  </div>
                </div>
              ))}

              <button className="import-card" onClick={() => fileRef.current?.click()}>
                <div><FilePlus size={24}/></div>
                <strong>Import a document</strong>
                <span>Upload TXT or Markdown</span>
              </button>
            </div>

            {documents.length === 0 && (
              <div className="empty-dashboard">
                <FileText size={42}/>
                <h3>Your workspace is ready</h3>
                <p>Create your first document to get started.</p>
                <button className="primary-btn" onClick={createDocument}>
                  <Plus size={17}/> Create your first document
                </button>
              </div>
            )}
          </section>
        ) : (
          <section className="editor-workspace">
            <div className="editor-header">
              <div className="editor-title">
                <div className="file-icon"><FileText size={20}/></div>
                <div>
                  <h2>{selected.title}</h2>
                  <span>{selected.is_owner ? 'Owned by you' : `Shared by ${selected.owner_email}`}</span>
                </div>
                {selected.is_owner &&
                  <button className="icon-btn" onClick={renameDocument} title="Rename">
                    <Pencil size={16}/>
                  </button>}
              </div>

              <div className="editor-actions">
                <button className="secondary-btn" onClick={() => fileRef.current?.click()}>
                  <Upload size={16}/> Import
                </button>
                {selected.is_owner && (
                  <button className="primary-btn" onClick={openShare}>
                    <Share2 size={16}/> Share
                  </button>
                )}
              </div>
            </div>

            <div className="format-toolbar">
              <ToolButton icon={Bold} label="Bold" active={editor?.isActive('bold')} action={() => command('bold')}/>
              <ToolButton icon={Italic} label="Italic" active={editor?.isActive('italic')} action={() => command('italic')}/>
              <ToolButton icon={UnderlineIcon} label="Underline" active={editor?.isActive('underline')} action={() => command('underline')}/>
              <div className="toolbar-divider"/>
              <ToolButton icon={Heading1} label="Heading 1" active={editor?.isActive('heading', {level: 1})} action={() => command('h1')}/>
              <ToolButton icon={Heading2} label="Heading 2" active={editor?.isActive('heading', {level: 2})} action={() => command('h2')}/>
              <div className="toolbar-divider"/>
              <ToolButton icon={List} label="Bulleted list" active={editor?.isActive('bulletList')} action={() => command('bullet')}/>
              <ToolButton icon={ListOrdered} label="Numbered list" active={editor?.isActive('orderedList')} action={() => command('ordered')}/>
            </div>

            <div className="editor-page">
              <div className="page-content">
                <EditorContent editor={editor}/>
              </div>
              <div className="editor-footer">
                <span>DocSpace Editor</span>
                <span>{content.replace(/<[^>]*>/g, '').trim().split(/\s+/).filter(Boolean).length} words</span>
              </div>
            </div>
          </section>
        )}
      </main>

      <input
        ref={fileRef}
        type="file"
        accept=".txt,.md"
        hidden
        onChange={uploadFile}
      />

      {shareOpen && (
        <div className="modal-overlay" onClick={() => setShareOpen(false)}>
          <div className="share-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-heading">
              <div><h2>Share document</h2><p>Invite someone to collaborate.</p></div>
              <button className="icon-btn" onClick={() => setShareOpen(false)}><X size={19}/></button>
            </div>
            <form onSubmit={shareDocument}>
              <label>Email address</label>
              <div className="share-input">
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={shareEmail}
                  onChange={e => setShareEmail(e.target.value)}
                />
                <button className="primary-btn" type="submit">Invite</button>
              </div>
            </form>
            <div className="share-list-title">People with access</div>
            <div className="share-person">
              <div className="user-avatar">{user[0].toUpperCase()}</div>
              <div><strong>{user}</strong><span>Owner</span></div>
            </div>
            {shares.map(share => (
              <div className="share-person" key={share.email}>
                <div className="user-avatar collaborator-avatar">{share.email[0].toUpperCase()}</div>
                <div><strong>{share.email}</strong><span>Editor</span></div>
                <Check size={16} className="check-icon"/>
              </div>
            ))}
            <p className="share-note">People with access can edit this document. Only the owner can invite others or delete it.</p>
          </div>
        </div>
      )}

      {notice && <div className="toast"><Check size={17}/>{notice}</div>}
    </div>
  )
}
