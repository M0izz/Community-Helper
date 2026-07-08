import React, { useState, useRef } from 'react';
import { UploadCloud, CheckCircle, AlertCircle, Loader2, X, ImagePlus, Sparkles } from 'lucide-react';
import { verifyResolution } from '../services/gemini';
import { db, storage } from '../config/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

function ResolveIssueModal({ issue, onClose, isMock }) {
  const fileInputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verificationResult, setVerificationResult] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState(null);

  const handleFileChange = (e) => {
    const selected = e.target.files[0];
    if (selected) {
      setFile(selected);
      setPreview(URL.createObjectURL(selected));
      setVerificationResult(null);
      setError(null);
    }
  };

  const handleVerify = async () => {
    if (!file) return;
    setIsVerifying(true);
    setError(null);
    try {
      const beforeResponse = await fetch(issue.imageUrl);
      const beforeBlob = await beforeResponse.blob();
      const result = await verifyResolution(beforeBlob, file);
      setVerificationResult(result);
    } catch (err) {
      console.error(err);
      setError('Failed to run AI verification. Check your Gemini API key.');
    }
    setIsVerifying(false);
  };

  const handleFinalize = async () => {
    // In mock/demo mode, simulate resolution without Firestore
    if (isMock) {
      onClose();
      return;
    }
    if (!verificationResult?.isResolved) return;
    setIsUpdating(true);
    try {
      const storageRef = ref(storage, `resolutions/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const afterImageUrl = await getDownloadURL(uploadResult.ref);
      const issueRef = doc(db, 'issues', issue.id);
      await updateDoc(issueRef, {
        status: 'resolved',
        resolutionImageUrl: afterImageUrl,
        resolutionNotes: verificationResult.reason,
        resolvedAt: new Date(),
      });
      onClose();
    } catch (err) {
      console.error(err);
      setError('Failed to update issue status.');
      setIsUpdating(false);
    }
  };

  const canFinalize = isMock || verificationResult?.isResolved;

  return (
    <div
      className="modal-overlay"
      onClick={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal-content">

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
          <div>
            <h2 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>Verify Resolution</h2>
            <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 360 }}>
              Upload an "after" photo and run AI verification to confirm the issue has been resolved.
            </p>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: 10, width: 36, height: 36, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', flexShrink: 0 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Issue title strip */}
        <div style={{ background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.15)', borderRadius: 12, padding: '0.65rem 1rem', marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--primary)' }}>Issue</span>
          <span style={{ color: '#f4f4f0', fontSize: '0.875rem', fontWeight: 500 }}>{issue.title}</span>
        </div>

        {/* Before / After images */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.25rem' }}>
          {/* Before */}
          <div>
            <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 6 }}>Before</p>
            <div style={{ height: 160, borderRadius: 14, overflow: 'hidden', border: '1px solid rgba(255,255,255,0.08)' }}>
              <img src={issue.imageUrl} alt="Before" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </div>

          {/* After upload */}
          <div>
            <p style={{ fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)', marginBottom: 6 }}>After (Upload Proof)</p>
            <div
              onClick={() => fileInputRef.current.click()}
              style={{
                height: 160, borderRadius: 14, overflow: 'hidden', cursor: 'pointer',
                border: `2px dashed ${preview ? 'rgba(212,175,55,0.4)' : 'rgba(255,255,255,0.12)'}`,
                background: preview ? 'transparent' : 'rgba(255,255,255,0.02)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                transition: 'border-color 0.2s',
                position: 'relative',
              }}
              onMouseEnter={e => { if (!preview) e.currentTarget.style.borderColor = 'rgba(212,175,55,0.4)'; }}
              onMouseLeave={e => { if (!preview) e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; }}
            >
              <input type="file" accept="image/*" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileChange} />
              {preview ? (
                <>
                  <img src={preview} alt="After Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.35)', display: 'flex', alignItems: 'center', justifyContent: 'center', opacity: 0, transition: 'opacity 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.opacity = 1}
                    onMouseLeave={e => e.currentTarget.style.opacity = 0}
                  >
                    <span style={{ color: '#fff', fontSize: '0.75rem', fontWeight: 600 }}>Change Photo</span>
                  </div>
                </>
              ) : (
                <div style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  <ImagePlus size={28} style={{ marginBottom: 6, opacity: 0.5 }} />
                  <p style={{ margin: 0, fontSize: '0.75rem' }}>Click to upload</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Error */}
        {error && (
          <div style={{ background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 10, padding: '0.75rem 1rem', marginBottom: '1rem', fontSize: '0.8rem', color: '#ef4444', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <AlertCircle size={15} /> {error}
          </div>
        )}

        {/* AI Verdict */}
        {verificationResult && (
          <div style={{
            background: verificationResult.isResolved ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)',
            border: `1px solid ${verificationResult.isResolved ? 'rgba(16,185,129,0.25)' : 'rgba(239,68,68,0.25)'}`,
            borderRadius: 14, padding: '1rem', marginBottom: '1.25rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, color: verificationResult.isResolved ? '#10b981' : '#ef4444', marginBottom: '0.4rem' }}>
              {verificationResult.isResolved ? <CheckCircle size={17} /> : <AlertCircle size={17} />}
              AI Verdict: {verificationResult.isResolved ? 'Issue Resolved' : 'Not Resolved'} — {verificationResult.confidence}% confidence
            </div>
            <p style={{ margin: 0, fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.5 }}>{verificationResult.reason}</p>
          </div>
        )}

        {/* Demo mode note */}
        {isMock && (
          <div style={{ background: 'rgba(212,175,55,0.06)', border: '1px solid rgba(212,175,55,0.2)', borderRadius: 10, padding: '0.65rem 1rem', marginBottom: '1rem', fontSize: '0.75rem', color: 'var(--primary)' }}>
            ✦ Demo Mode — Firestore update will be skipped. Click "Confirm" to close.
          </div>
        )}

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
          <button className="btn btn-secondary" onClick={onClose} disabled={isVerifying || isUpdating}>
            Cancel
          </button>

          {!verificationResult ? (
            <button
              className="btn btn-primary"
              onClick={handleVerify}
              disabled={!file || isVerifying}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              {isVerifying ? (
                <><Loader2 className="animate-spin" size={15} /> Verifying...</>
              ) : (
                <><Sparkles size={15} /> Run AI Verification</>
              )}
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={handleFinalize}
              disabled={isUpdating || (!canFinalize)}
              style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}
            >
              {isUpdating ? 'Updating...' : (verificationResult.isResolved || isMock) ? <><CheckCircle size={15} /> Confirm Resolution</> : 'Override: Mark Resolved Anyway'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default ResolveIssueModal;
