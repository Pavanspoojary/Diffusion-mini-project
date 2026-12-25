// sloppy-allow-file: WORD_BUDGET_EXCEEDED
import React, { useState, useEffect, useRef } from 'react';
import {
  IconClose,
  IconMedia,
  IconChevronDown,
  IconEye,
  IconTag,
  IconCommentBubble,
  IconCollaborate,
  IconProofread,
  IconLink,
  IconPin,
  IconClock,
  IconVideo,
  IconArticle,
  IconCheck,
  VerifiedBadge,
  UserAvatar
} from './Icons';
import { COMMUNITIES, CATEGORY_MENU, USERS } from '../data/initialData';
import { sanitizeHref } from '../utils/urlUtils';
import './ComposeModal.css';

const MAX_CHARS = 500;
const MAX_CHARS_ARTICLE = 3000;

const COMMENT_OPTIONS = ['Anyone', 'People you mention', 'My connections'];

export default function ComposeModal({
  isOpen,
  onClose,
  currentUser,
  onPublishNotice,
  intent,
  users = USERS
}) {
  const [text, setText] = useState('');
  const [articleTitle, setArticleTitle] = useState('');
  const [selectedBranches, setSelectedBranches] = useState(() =>
    currentUser.branch === 'ALL' ? ['ALL'] : [currentUser.branch]
  );
  const [showAudience, setShowAudience] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState(['Academic']);
  const [showCategories, setShowCategories] = useState(false);
  const [expandedCatGroup, setExpandedCatGroup] = useState('Club');
  const [currentMode, setCurrentMode] = useState('text');
  const [isImportant, setIsImportant] = useState(false);

  // Media state (strictly user files, no demo images)
  const [media, setMedia] = useState('');
  const [mediaKind, setMediaKind] = useState(null); // 'photo' | 'video' | 'document'
  const [mediaName, setMediaName] = useState('');
  const [mediaSize, setMediaSize] = useState('');

  const [commentAudience, setCommentAudience] = useState('Anyone');
  const [collaborators, setCollaborators] = useState([]);
  const [showCollaborators, setShowCollaborators] = useState(false);
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [linkUrl, setLinkUrl] = useState('');
  const [proofreadMsg, setProofreadMsg] = useState('');
  const [scheduledAt, setScheduledAt] = useState('');
  const [showSchedule, setShowSchedule] = useState(false);
  const [isReadingFile, setIsReadingFile] = useState(false);
  const fileReader = useRef(null);

  // Hidden file inputs
  const dialogRef = useRef(null);
  const audienceRef = useRef(null);
  const categoryRef = useRef(null);
  const collabRef = useRef(null);
  const dateRef = useRef(null);

  useEffect(() => {
    if (showSchedule) dateRef.current?.scrollIntoView({ block: 'nearest' });
  }, [showSchedule]);

  useEffect(() => {
    if (showCollaborators) collabRef.current?.scrollIntoView({ block: 'nearest' });
  }, [showCollaborators]);
  const mediaInputRef = useRef(null);
  const photoInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const docInputRef = useRef(null);

  useEffect(() => {
    function handleClickOutside(e) {
      if (collabRef.current && !collabRef.current.contains(e.target)) {
        setShowCollaborators(false);
      }
      if (audienceRef.current && !audienceRef.current.contains(e.target)) {
        setShowAudience(false);
      }
      if (categoryRef.current && !categoryRef.current.contains(e.target)) {
        setShowCategories(false);
      }
    }
    if (showCollaborators || showAudience || showCategories) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showCollaborators, showAudience, showCategories]);

  const isArticle = currentMode === 'article';
  const charLimit = isArticle ? MAX_CHARS_ARTICLE : MAX_CHARS;
  const charCount = text.length;
  const charOver = charCount > charLimit;

  useEffect(() => {
    if (isOpen && dialogRef.current) {
      if (!dialogRef.current.open) dialogRef.current.showModal();
    } else if (!isOpen && dialogRef.current && dialogRef.current.open) {
      dialogRef.current.close();
    }
  }, [isOpen]);

  // Reset or initialize modal state when opened
  useEffect(() => {
    if (!isOpen) return;

    const initialMode = intent?.mode || 'text';
    setCurrentMode(initialMode);
    setText('');
    setArticleTitle('');
    const targetBranch = intent?.branch || currentUser.branch || 'ALL';
    setSelectedBranches(targetBranch === 'ALL' ? ['ALL'] : [targetBranch]);
    setShowAudience(false);
    setSelectedCategories(['Academic']);
    setShowCategories(false);
    setIsImportant(Boolean(intent?.isImportant));
    setCommentAudience('Anyone');
    setCollaborators([]);
    setShowCollaborators(false);
    setShowLinkInput(false);
    setLinkInput('');
    setLinkUrl('');
    setProofreadMsg('');
    setScheduledAt('');
    setShowSchedule(false);
    setIsReadingFile(false);

    // If a real file was passed from the opener, use it; otherwise media starts clean
    if (intent?.initialMedia) {
      setMedia(intent.initialMedia);
      setMediaKind(intent.initialMediaKind || initialMode);
      setMediaName(intent.initialMediaName || '');
      setMediaSize(intent.initialMediaSize || '');
    } else {
      setMedia('');
      setMediaKind(null);
      setMediaName('');
      setMediaSize('');
    }
    return () => fileReader.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, intent]);

  if (!isOpen) return null;

  const formatFileSize = (bytes) => {
    if (!bytes) return '';
    return bytes > 1024 * 1024
      ? `${(bytes / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.round(bytes / 1024)} KB`;
  };

  const handleFileUpload = (e, explicitKind = null) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let kind = explicitKind;
    if (!kind) {
      if (file.type.startsWith('video/')) kind = 'video';
      else if (file.type.startsWith('image/')) kind = 'photo';
      else kind = 'document';
    }

    fileReader.current?.abort();
    const reader = new FileReader();
    fileReader.current = reader;
    setIsReadingFile(true);
    reader.onloadend = () => setIsReadingFile(false);
    reader.onerror = () => setProofreadMsg('Could not read the attachment. Choose another file.');
    reader.onload = (event) => {
      setMedia(event.target.result);
      setMediaKind(kind);
      setMediaName(file.name);
      setMediaSize(formatFileSize(file.size));
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddLink = () => {
    const safeUrl = sanitizeHref(linkInput.trim());
    if (!safeUrl) {
      setProofreadMsg('Please enter a valid http/https URL.');
      return;
    }
    setProofreadMsg('');
    setLinkUrl(safeUrl);
    setLinkInput('');
    setShowLinkInput(false);
  };

  const runProofread = () => {
    if (!text.trim()) {
      setProofreadMsg('Type some text before checking');
      return;
    }

    let cleaned = text;
    const issues = [];

    // Redundant spaces
    if (/[ \t]{2,}/.test(cleaned)) {
      issues.push('spacing');
      cleaned = cleaned.replace(/[ \t]{2,}/g, ' ');
    }

    // Punctuation spacing
    if (/\s+([.,;:!?])/.test(cleaned)) {
      issues.push('punctuation');
      cleaned = cleaned.replace(/\s+([.,;:!?])/g, '$1');
    }

    // Capitalize beginning of sentences
    const capitalized = cleaned.replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, prefix, char) => prefix + char.toUpperCase());
    if (capitalized !== cleaned) {
      issues.push('capitalization');
      cleaned = capitalized;
    }

    // Repeated words
    if (/\b(\w+)\s+\1\b/i.test(cleaned)) {
      issues.push('duplicate words');
      cleaned = cleaned.replace(/\b(\w+)\s+\1\b/gi, '$1');
    }

    if (issues.length > 0) {
      setText(cleaned);
      setProofreadMsg(`Polished: ${issues.join(', ')}`);
    } else {
      setProofreadMsg('Text looks clean and ready');
    }
  };

  const toggleCollaborator = (roleKey) => {
    setCollaborators((prev) =>
      prev.includes(roleKey) ? prev.filter((k) => k !== roleKey) : [...prev, roleKey]
    );
  };

  const postDisabled = currentUser.roleKey === 'student' || isReadingFile || charOver ||
    (!text.trim() && !media && !(isArticle && articleTitle.trim()));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (postDisabled) return;
    const pendingLink = showLinkInput && linkInput.trim();
    const finalLink = sanitizeHref(pendingLink || linkUrl);
    if (pendingLink && !finalLink) {
      setProofreadMsg('Enter a valid link before publishing.');
      return;
    }

    const branchValue =
      selectedBranches.length === 0 ||
      selectedBranches.includes('ALL') ||
      selectedBranches.length >= COMMUNITIES.length
        ? 'ALL'
        : selectedBranches.join(',');

    const categoryValue =
      selectedCategories.length > 0 ? selectedCategories.join(', ') : 'Academic';

    onPublishNotice({
      articleTitle: isArticle ? articleTitle.trim() : null,
      text: text.trim(),
      branch: branchValue,
      category: categoryValue,
      isImportant,
      media: media || null,
      mediaKind: mediaKind || null,
      mediaName: mediaName || null,
      mediaSize: mediaSize || null,
      linkUrl: finalLink || null,
      comments: commentAudience,
      collaborators: collaborators.map((k) => users[k]).filter(Boolean),
      time: scheduledAt ? new Date(scheduledAt).toLocaleString() : 'Just now',
      timestamp: scheduledAt ? new Date(scheduledAt).getTime() : Date.now()
    });

    onClose();
  };


  return (
    <dialog
      ref={dialogRef}
      closedby="closerequest"
      aria-labelledby="compose-title"
      className="x-modal li-compose-modal"
      onClose={onClose}
    >
      {/* Hidden file pickers */}
      <input
        type="file"
        ref={mediaInputRef}
        accept="image/*,video/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e)}
      />
      <input
        type="file"
        ref={photoInputRef}
        accept="image/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, 'photo')}
      />
      <input
        type="file"
        ref={videoInputRef}
        accept="video/*"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, 'video')}
      />
      <input
        type="file"
        ref={docInputRef}
        accept=".pdf,.doc,.docx,.txt"
        style={{ display: 'none' }}
        onChange={(e) => handleFileUpload(e, 'document')}
      />

      <div className="modal-dialog-content">
        <header className="compose-heading">
          <h2 id="compose-title">{isArticle ? 'New article' : 'New notice'}</h2>
          <button
            type="button"
            className="modal-close-btn"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <IconClose className="li-icon" />
          </button>
        </header>
        <form onSubmit={handleSubmit} className="li-compose-form">
          <div className="compose-scroll">
            {/* Identity row */}
            <div className="li-compose-top">
              <div className="li-compose-identity">
                <UserAvatar user={currentUser} sizeClass="avatar-lg" />
                <div className="li-compose-identity-text">
                  <div className="li-compose-name-wrap">
                    <span className="li-compose-name-btn" style={{ cursor: 'default' }}>
                      {currentUser.name}
                    </span>
                  </div>
                  <div className="li-compose-sub">
                    {currentUser.role} · {currentUser.handle}
                  </div>
                </div>
              </div>

              <button type="button" className="compose-mode" aria-pressed={isArticle}
                onClick={() => setCurrentMode(isArticle ? 'text' : 'article')}>
                <IconArticle /> Article
              </button>
            </div>
            {/* Audience / category pills */}
            <div className="compose-targets">
              <div className="li-pill-wrap compose-audience-wrap" ref={audienceRef}>
                <button
                  type="button"
                  className="li-pill compose-audience-btn"
                  onClick={() => setShowAudience((v) => !v)}
                  aria-expanded={showAudience}
                  aria-haspopup="listbox"
                  title="Who can see this notice"
                >
                  <IconEye />
                  <span className="li-pill-label">Audience</span>
                  <span className="compose-audience-value">
                    {selectedBranches.includes('ALL')
                      ? 'All departments'
                      : selectedBranches.length === 1
                        ? `s/${selectedBranches[0]}`
                        : `${selectedBranches.length} departments`}
                  </span>
                  <IconChevronDown className={showAudience ? 'open' : ''} />
                </button>
                {showAudience && (
                  <div className="li-menu compose-audience-menu" role="listbox" aria-multiselectable="true">
                    <button
                      type="button"
                      className={`li-collab-option ${selectedBranches.includes('ALL') ? 'selected' : ''}`}
                      onClick={() => setSelectedBranches(['ALL'])}
                      role="option"
                      aria-selected={selectedBranches.includes('ALL')}
                    >
                      <span className={`li-collab-checkbox ${selectedBranches.includes('ALL') ? 'checked' : ''}`}>
                        {selectedBranches.includes('ALL') && '✓'}
                      </span>
                      <div className="li-collab-info">
                        <span className="li-collab-name">All departments</span>
                      </div>
                    </button>
                    {COMMUNITIES.map((b) => {
                      const isChecked = selectedBranches.includes('ALL') || selectedBranches.includes(b.id);
                      const isIndividuallyChecked = !selectedBranches.includes('ALL') && selectedBranches.includes(b.id);
                      return (
                        <button
                          key={b.id}
                          type="button"
                          className={`li-collab-option ${isIndividuallyChecked ? 'selected' : ''}`}
                          onClick={() => {
                            setSelectedBranches((prev) => {
                              if (prev.includes('ALL')) {
                                return [b.id];
                              }
                              const next = prev.includes(b.id)
                                ? prev.filter((id) => id !== b.id)
                                : [...prev, b.id];
                              if (next.length === 0 || next.length >= COMMUNITIES.length) {
                                return ['ALL'];
                              }
                              return next;
                            });
                          }}
                          role="option"
                          aria-selected={isChecked}
                        >
                          <span className={`li-collab-checkbox ${isIndividuallyChecked ? 'checked' : ''}`}>
                            {isIndividuallyChecked && '✓'}
                          </span>
                          <div className="li-collab-info">
                            <span className="li-collab-name">{b.slug}</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="li-pill-wrap compose-audience-wrap" ref={categoryRef}>
                <button
                  type="button"
                  className="li-pill compose-audience-btn"
                  onClick={() => setShowCategories((v) => !v)}
                  aria-expanded={showCategories}
                  aria-haspopup="listbox"
                  title="Notice category"
                >
                  <IconTag />
                  <span className="li-pill-label">Category</span>
                  <span className="compose-audience-value">
                    {selectedCategories.length === 1
                      ? selectedCategories[0]
                      : `${selectedCategories[0]} +${selectedCategories.length - 1}`}
                  </span>
                  <IconChevronDown className={showCategories ? 'open' : ''} />
                </button>
                {showCategories && (
                  <div className="li-menu compose-audience-menu compose-category-menu" role="listbox" aria-multiselectable="true">
                    {CATEGORY_MENU.filter((c) => c.label !== 'All').map((opt) => {
                      const hasChildren = Array.isArray(opt.children) && opt.children.length > 0;
                      if (!hasChildren) {
                        const isChecked = selectedCategories.includes(opt.label);
                        return (
                          <button
                            key={opt.label}
                            type="button"
                            className={`li-collab-option ${isChecked ? 'selected' : ''}`}
                            onClick={() => {
                              setSelectedCategories((prev) => {
                                if (prev.includes(opt.label)) {
                                  return prev.length > 1 ? prev.filter((c) => c !== opt.label) : prev;
                                }
                                return [...prev, opt.label];
                              });
                            }}
                            role="option"
                            aria-selected={isChecked}
                          >
                            <span className={`li-collab-checkbox ${isChecked ? 'checked' : ''}`}>
                              {isChecked && '✓'}
                            </span>
                            <div className="li-collab-info">
                              <span className="li-collab-name">{opt.label}</span>
                            </div>
                          </button>
                        );
                      }

                      const isExpanded = expandedCatGroup === opt.label;
                      const selectedCount = opt.children.filter((ch) => selectedCategories.includes(ch)).length;
                      return (
                        <div key={opt.label} className="compose-cat-group">
                          <button
                            type="button"
                            className={`li-collab-option compose-cat-group-toggle ${selectedCount > 0 ? 'selected' : ''}`}
                            onClick={() => setExpandedCatGroup(isExpanded ? null : opt.label)}
                            aria-expanded={isExpanded}
                          >
                            <div className="li-collab-info">
                              <span className="li-collab-name">
                                {opt.label}{selectedCount > 0 ? ` (${selectedCount})` : ''}
                              </span>
                            </div>
                            <IconChevronDown className={`compose-cat-group-arrow ${isExpanded ? 'open' : ''}`} />
                          </button>
                          {isExpanded && (
                            <div className="compose-cat-sublist">
                              {opt.children.map((child) => {
                                const isChildChecked = selectedCategories.includes(child);
                                return (
                                  <button
                                    key={child}
                                    type="button"
                                    className={`li-collab-option compose-cat-subopt ${isChildChecked ? 'selected' : ''}`}
                                    onClick={() => {
                                      setSelectedCategories((prev) => {
                                        if (prev.includes(child)) {
                                          return prev.length > 1 ? prev.filter((c) => c !== child) : prev;
                                        }
                                        return [...prev, child];
                                      });
                                    }}
                                    role="option"
                                    aria-selected={isChildChecked}
                                  >
                                    <span className={`li-collab-checkbox ${isChildChecked ? 'checked' : ''}`}>
                                      {isChildChecked && '✓'}
                                    </span>
                                    <div className="li-collab-info">
                                      <span className="li-collab-name">{child}</span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

            </div>

            <div className="compose-editor">
              {/* Article mode headline */}
              {isArticle && (
                <input
                  type="text"
                  className="li-article-title-input"
                  aria-label="Article headline"
                  placeholder="Article headline"
                  value={articleTitle}
                  onChange={(e) => setArticleTitle(e.target.value)}
                  autoFocus
                />
              )}

              <textarea
                className="li-compose-textarea"
                aria-label={isArticle ? 'Article body' : 'Notice text'}
                placeholder={isArticle ? 'Write your article…' : 'What should students know?'}
                rows={isArticle ? 8 : 5}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  setProofreadMsg('');
                }}
              />

              {/* Empty Upload Zone if in photo or video mode without media */}
              {!media && currentMode === 'photo' && (
                <button
                  type="button"
                  className="li-upload-zone"
                  style={{ width: '100%', border: '1px dashed var(--border-color)', background: 'transparent', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <IconMedia className="li-upload-zone-icon" />
                  <div className="li-upload-zone-text">
                    <strong>Click to choose a photo</strong>
                    <span>Supports PNG, JPG, WebP, GIF from your device</span>
                  </div>
                  <span className="li-upload-zone-btn">Browse Photo</span>
                </button>
              )}

              {!media && currentMode === 'video' && (
                <button
                  type="button"
                  className="li-upload-zone"
                  style={{ width: '100%', border: '1px dashed var(--border-color)', background: 'transparent', textAlign: 'left', font: 'inherit', color: 'inherit', cursor: 'pointer' }}
                  onClick={() => videoInputRef.current?.click()}
                >
                  <IconVideo className="li-upload-zone-icon video" />
                  <div className="li-upload-zone-text">
                    <strong>Click to choose a video</strong>
                    <span>Supports MP4, WebM, MOV video files</span>
                  </div>
                  <span className="li-upload-zone-btn">Browse Video</span>
                </button>
              )}

              {/* Media Preview: Real Photo, Video, or Document */}
              {media && (
                <div className="li-compose-preview">
                  {mediaKind === 'video' ? (
                    <video
                      src={media}
                      controls
                      playsInline
                      className="li-preview-video"
                    />
                  ) : mediaKind === 'document' ? (
                    <div className="li-compose-preview-doc">
                      <div className="li-compose-preview-doc-icon">
                        <IconArticle style={{ width: 22, height: 22 }} />
                      </div>
                      <div className="li-compose-preview-doc-info">
                        <span className="li-compose-preview-doc-title">{mediaName || 'Attached Document'}</span>
                        <span className="li-compose-preview-doc-meta">{mediaSize || 'File'}</span>
                      </div>
                    </div>
                  ) : (
                    <img src={media} alt="Attachment preview" />
                  )}

                  <div className="li-compose-preview-bar">
                    <span className="li-compose-preview-label">
                      {mediaKind === 'video'
                        ? `Video attached ${mediaName ? `· ${mediaName}` : ''} ${mediaSize ? `(${mediaSize})` : ''}`
                        : mediaKind === 'document'
                          ? `Document attached ${mediaName ? `· ${mediaName}` : ''}`
                          : `Photo attached ${mediaName ? `· ${mediaName}` : ''} ${mediaSize ? `(${mediaSize})` : ''}`}
                    </span>
                    <button
                      type="button"
                      className="li-preview-remove"
                      onClick={() => {
                        setMedia('');
                        setMediaKind(null);
                        setMediaName('');
                        setMediaSize('');
                      }}
                      aria-label="Remove attachment"
                      title="Remove attachment"
                    >
                      <IconClose className="li-icon" />
                    </button>
                  </div>
                </div>
              )}

              {/* Attached Link Chip */}
              {linkUrl && (
                <div className="li-link-chip">
                  <IconLink />
                  <span>{linkUrl}</span>
                  <button
                    type="button"
                    onClick={() => setLinkUrl('')}
                    title="Remove link"
                    aria-label="Remove link"
                  >
                    <IconClose style={{ width: 14, height: 14 }} />
                  </button>
                </div>
              )}

              {/* Link Input Row */}
              {showLinkInput && (
                <div className="li-link-row">
                  <input
                    type="text"
                    className="li-link-input"
                    aria-label="Link URL"
                    inputMode="url"
                    placeholder="Paste a link"
                    value={linkInput}
                    autoFocus
                    onChange={(e) => setLinkInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') { e.preventDefault(); handleAddLink(); }
                      if (e.key === 'Escape') { e.preventDefault(); setShowLinkInput(false); }
                    }}
                  />
                  <button type="button" className="li-link-add" onClick={handleAddLink}>Add Link</button>
                </div>
              )}

              {/* Toolbar */}
              <div className="li-compose-toolbar">
                <button
                  type="button"
                  className="li-proofread-pill"
                  onClick={runProofread}
                  title="Clean formatting, spacing & capitalization"
                >
                  <IconProofread />
                  <span>Proofread</span>
                </button>

                <div className="li-compose-tools">
                  {/* Media Picker Button: opens native device file chooser */}
                  <button
                    type="button"
                    className="li-tool-btn"
                    onClick={() => mediaInputRef.current?.click()}
                    title="Upload Photo or Video"
                    aria-label="Upload Photo or Video"
                  >
                    <IconMedia className="li-icon" />
                  </button>

                  {/* Link Button */}
                  <button
                    type="button"
                    className={`li-tool-btn ${showLinkInput || linkUrl ? 'active' : ''}`}
                    onClick={() => setShowLinkInput((v) => !v)}
                    title="Attach link"
                    aria-label="Attach link"
                  >
                    <IconLink />
                  </button>

                  <button type="button" className="li-tool-btn" aria-label="Attach document"
                    title="Attach PDF or document" onClick={() => docInputRef.current?.click()}>
                    <IconArticle />
                  </button>
                </div>
              </div>
              {(isReadingFile || proofreadMsg) && (
                <p className="compose-feedback" role="status">{isReadingFile ? 'Reading attachment…' : proofreadMsg}</p>
              )}
            </div>

            <div className="compose-settings">
              <button type="button" className="li-pill compose-pin" aria-pressed={isImportant}
                onClick={() => setIsImportant((value) => !value)}>
                <IconPin filled={isImportant} />
                <span>Pin as important</span>
                <span className="compose-switch" aria-hidden="true" />
              </button>
              <label className="li-pill" title="Who can comment">
                <IconCommentBubble />
                <span className="li-pill-label">Comments</span>
                <select
                  className="li-pill-select"
                  aria-label="Comments"
                  value={commentAudience}
                  onChange={(e) => setCommentAudience(e.target.value)}
                >
                  {COMMENT_OPTIONS.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
                <IconChevronDown />
              </label>

              <div className="li-pill-wrap" ref={collabRef}>
                <button
                  type="button"
                  className={`li-pill li-pill-button ${collaborators.length > 0 ? 'active' : ''}`}
                  onClick={() => setShowCollaborators((v) => !v)}
                  aria-expanded={showCollaborators}
                  title="Add co-authors or faculty collaborators"
                >
                  <IconCollaborate />
                  <span>
                    {collaborators.length > 0
                      ? `Collaborators (${collaborators.length})`
                      : 'Add collaborators'}
                  </span>
                  <IconChevronDown className={`li-collab-arrow ${showCollaborators ? 'open' : ''}`} />
                </button>
                {showCollaborators && (
                  <div className="li-menu li-collab-menu" role="menu">
                    <div className="li-collab-menu-header">
                      <span className="li-collab-menu-title">Co-Authors & Faculty</span>
                      {collaborators.length > 0 && (
                        <button
                          type="button"
                          className="li-collab-clear-btn"
                          onClick={() => setCollaborators([])}
                        >
                          Clear all
                        </button>
                      )}
                    </div>
                    {Object.entries(users)
                      .filter(([roleKey, u]) => roleKey !== 'student' && roleKey !== currentUser.roleKey)
                      .map(([roleKey, u]) => {
                        const isSelected = collaborators.includes(roleKey);
                        return (
                          <button
                            key={roleKey}
                            type="button"
                            className={`li-collab-item ${isSelected ? 'selected' : ''}`}
                            onClick={() => toggleCollaborator(roleKey)}
                            role="menuitemcheckbox"
                            aria-checked={isSelected}
                          >
                            <span className="avatar avatar-sm" style={{ background: u.avatarBg, flexShrink: 0 }}>
                              <span>{u.avatarChar}</span>
                            </span>
                            <div className="li-collab-item-info">
                              <div className="li-collab-name-row">
                                <span className="li-menu-item-name">{u.name}</span>
                                <VerifiedBadge type={u.verifiedType} />
                              </div>
                              <span className="li-menu-item-sub">
                                {u.department || u.role} · {u.handle}
                              </span>
                            </div>
                            <div className={`li-collab-checkbox ${isSelected ? 'checked' : ''}`}>
                              {isSelected && <IconCheck style={{ width: 12, height: 12 }} />}
                            </div>
                          </button>
                        );
                      })}
                  </div>
                )}
              </div>
            </div>

            {/* Selected collaborators */}
            {collaborators.length > 0 && (
              <div className="li-collab-strip">
                {collaborators.map((roleKey) => {
                  const u = users[roleKey];
                  if (!u) return null;
                  return (
                    <span key={roleKey} className="li-collab-chip">
                      <span className="avatar avatar-sm" style={{ background: u.avatarBg }}>
                        <span>{u.avatarChar}</span>
                      </span>
                      {u.name}
                      <button
                        type="button"
                        onClick={() => toggleCollaborator(roleKey)}
                        aria-label={`Remove ${u.name}`}
                      >
                        <IconClose className="li-icon-sm" />
                      </button>
                    </span>
                  );
                })}
              </div>
            )}

            {showSchedule && (
              <label className="compose-date" ref={dateRef}>
                Post date
                <input type="datetime-local" className="li-schedule-input" value={scheduledAt}
                  onChange={(event) => setScheduledAt(event.target.value)} />
                <span>This changes the displayed date. The notice publishes immediately.</span>
              </label>
            )}
          </div>
          <div className="li-compose-footer">
            <button type="button" className="li-schedule-btn" aria-expanded={showSchedule}
              onClick={() => {
                if (showSchedule) setScheduledAt('');
                setShowSchedule(!showSchedule);
              }}>
              <IconClock />
              {showSchedule ? 'Use now' : 'Post date'}
            </button>
            <span className={`compose-char-counter ${charOver ? 'over' : charCount > charLimit * 0.8 ? 'warn' : ''}`}>
              {charCount}/{charLimit}
            </span>

            <button type="submit" className="li-post-btn" disabled={postDisabled}>Publish</button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
