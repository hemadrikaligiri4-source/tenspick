import React, { useState } from 'react';
import {
  UploadCloud,
  Download,
  FileText,
  Lock,
  FileUp,
  Pencil,
  Trash2,
  Check,
  X,
} from 'lucide-react';
import { usePortal } from '../../context/PortalContext';

export const FilesView = () => {
  const {
    files,
    uploadFile,
    updateFile,
    deleteFile,
    currentProject,
    sheetsUrl,
    addToast,
  } = usePortal();

  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showUploadForm, setShowUploadForm] = useState(false);
  const [fileName, setFileName] = useState('');
  const [fileCategory, setFileCategory] = useState('Client Assets');
  const [selectedFileObj, setSelectedFileObj] = useState(null);
  const [externalUrl, setExternalUrl] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  const [editingFileId, setEditingFileId] = useState(null);
  const [editName, setEditName] = useState('');
  const [editCategory, setEditCategory] = useState('Client Assets');

  const categories = [
    'All',
    'Contracts & NDA',
    'Requirement Docs & Notes',
    'Client Assets',
  ];

  const projectFiles = currentProject
    ? files.filter((f) => f.projectId === currentProject.id)
    : files;

  const filteredFiles = projectFiles.filter((f) => {
    if (selectedCategory === 'All') return true;
    return f.category === selectedCategory;
  });

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFileObj && !fileName.trim()) return;
    setIsUploading(true);
    try {
      await uploadFile({
        projectId: currentProject?.id || 'general',
        name: fileName.trim() || selectedFileObj?.name,
        category: fileCategory,
        fileObj: selectedFileObj,
        externalUrl: externalUrl.trim(),
      });
      setFileName('');
      setSelectedFileObj(null);
      setExternalUrl('');
      setShowUploadForm(false);
    } catch (err) {
      addToast('File Upload Error', err.message, 'warning');
    } finally {
      setIsUploading(false);
    }
  };

  const startEdit = (file) => {
    setEditingFileId(file.id);
    setEditName(file.name);
    setEditCategory(file.category);
  };

  const saveEdit = (fileId) => {
    if (!editName.trim()) return;
    updateFile(fileId, { name: editName, category: editCategory });
    setEditingFileId(null);
  };

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-purple-500/20 border border-purple-500/30 px-3 py-0.5 text-xs font-bold text-purple-300">
              Section 9: Files & Documents Vault
            </span>
            <span className="text-xs text-slate-400">
              {sheetsUrl ? 'Google Drive + Google Sheets Vault' : 'Encrypted Cloud Repository'}
            </span>
          </div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight mt-1">
            Documents, Proposals & Client Assets
          </h1>
          <p className="text-xs text-slate-300">
            Upload, rename, download, and manage contracts, specs, and assets stored in Google Drive & Sheets.
          </p>
        </div>

        <button
          onClick={() => setShowUploadForm(!showUploadForm)}
          className="flex items-center gap-2 rounded-xl bg-purple-600 px-4 py-2.5 text-xs font-bold text-white shadow-lg shadow-purple-600/30 hover:bg-purple-500 transition"
        >
          <UploadCloud className="h-4 w-4" />
          <span>Upload Asset / Document</span>
        </button>
      </div>

      {/* Upload Form */}
      {showUploadForm && (
        <form
          onSubmit={handleUpload}
          className="rounded-3xl border border-purple-500/30 bg-purple-950/20 p-5 shadow-xl text-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-white">
              {sheetsUrl
                ? 'Upload File to Google Drive & Save in Google Sheets'
                : 'Upload Asset into Project Vault'}
            </h3>
            <span className="text-[11px] text-purple-300 font-mono">
              {sheetsUrl ? 'Direct Drive Upload (up to 20 MB)' : 'Local Session Storage'}
            </span>
          </div>

          <label className="flex items-center gap-3 cursor-pointer rounded-2xl border border-dashed border-purple-500/40 bg-slate-950/60 px-4 py-3 text-slate-300 hover:border-purple-400 transition">
            <FileUp className="h-5 w-5 text-purple-400 shrink-0" />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-white truncate">
                {selectedFileObj ? selectedFileObj.name : 'Click to pick a file (PDF, PNG, ZIP, DOCX...)'}
              </p>
              <p className="text-[11px] text-slate-400">
                {selectedFileObj
                  ? `Ready to upload (${(selectedFileObj.size / 1024).toFixed(1)} KB)`
                  : 'Or leave blank and paste a Google Drive / Dropbox link below'}
              </p>
            </div>
            <input
              type="file"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0] || null;
                setSelectedFileObj(f);
                if (f) setFileName(f.name);
              }}
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-slate-300 mb-1">Display Name:</label>
              <input
                type="text"
                required={!selectedFileObj}
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="e.g., Brand_Assets_Package.zip"
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Target Vault Category:</label>
              <select
                value={fileCategory}
                onChange={(e) => setFileCategory(e.target.value)}
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white focus:border-purple-500 focus:outline-none"
              >
                <option value="Client Assets">Client Assets (Logo, photos, brand colors)</option>
                <option value="Requirement Docs & Notes">Requirement Docs & Meeting Notes</option>
                <option value="Contracts & NDA">Proposal, Agreement & NDA</option>
              </select>
            </div>
          </div>

          {!selectedFileObj && (
            <div>
              <label className="block text-slate-300 mb-1">External File Link (Optional):</label>
              <input
                type="url"
                value={externalUrl}
                onChange={(e) => setExternalUrl(e.target.value)}
                placeholder="https://drive.google.com/file/d/..."
                className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white font-mono focus:border-purple-500 focus:outline-none"
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setShowUploadForm(false)}
              className="rounded-xl px-4 py-2 text-slate-400 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isUploading}
              className="rounded-xl bg-purple-600 px-5 py-2 font-bold text-white hover:bg-purple-500 disabled:opacity-50"
            >
              {isUploading ? 'Uploading to Google Drive...' : 'Confirm Upload'}
            </button>
          </div>
        </form>
      )}

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 text-xs overflow-x-auto pb-1">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-4 py-2 font-semibold transition whitespace-nowrap ${
              selectedCategory === cat
                ? 'bg-purple-600 text-white shadow'
                : 'text-slate-400 hover:text-white hover:bg-white/5 border border-white/5'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Files Grid */}
      {filteredFiles.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-slate-900/40 p-12 text-center text-slate-400">
          <FileText className="h-10 w-10 mx-auto text-slate-600 mb-2" />
          <p className="text-sm font-semibold text-white">No files in this folder yet</p>
          <p className="text-xs mt-1">Click Upload Asset / Document above to store files in Google Drive & Sheets.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="rounded-3xl border border-white/10 bg-slate-900/60 p-5 shadow-xl backdrop-blur-md flex flex-col justify-between hover:border-purple-500/30 transition"
            >
              {editingFileId === file.id ? (
                <div className="space-y-3 text-xs">
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-purple-500/40 px-3 py-2 text-white"
                  />
                  <select
                    value={editCategory}
                    onChange={(e) => setEditCategory(e.target.value)}
                    className="w-full rounded-xl bg-slate-950 border border-white/10 px-3 py-2 text-white"
                  >
                    <option value="Client Assets">Client Assets</option>
                    <option value="Requirement Docs & Notes">Requirement Docs & Notes</option>
                    <option value="Contracts & NDA">Contracts & NDA</option>
                  </select>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setEditingFileId(null)}
                      className="flex items-center gap-1 rounded-lg px-3 py-1.5 text-slate-400 hover:text-white"
                    >
                      <X className="h-3.5 w-3.5" />
                      <span>Cancel</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => saveEdit(file.id)}
                      className="flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-bold text-white hover:bg-emerald-500"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>Save</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-purple-500/20 text-purple-300 border border-purple-500/30 shrink-0">
                    <FileText className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <span className="rounded bg-white/5 px-2 py-0.5 text-[10px] text-purple-300 font-bold border border-white/10">
                      {file.category}
                    </span>
                    <h4 className="text-xs font-bold text-white truncate mt-1">
                      {file.name}
                    </h4>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Uploaded by {file.uploadedBy} on {file.uploadDate} • Size: {file.size}
                    </p>
                  </div>
                </div>
              )}

              <div className="mt-4 pt-3 border-t border-white/5 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="flex items-center gap-1 text-[11px] text-slate-500">
                  <Lock className="h-3 w-3 text-emerald-400" />
                  <span>{file.driveFileId ? 'Google Drive Vault' : 'Stored Link'}</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEdit(file)}
                    className="rounded-xl bg-white/5 hover:bg-white/10 p-2 text-slate-300 hover:text-white transition"
                    title="Rename or change category"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteFile(file.id)}
                    className="rounded-xl bg-rose-950/40 hover:bg-rose-900/60 p-2 text-rose-300 transition"
                    title="Delete from Google Sheets & Drive"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  <a
                    href={file.secureDownloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={file.name}
                    className="flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-purple-600 hover:text-white px-3 py-1.5 text-slate-300 font-semibold transition"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>Download</span>
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
