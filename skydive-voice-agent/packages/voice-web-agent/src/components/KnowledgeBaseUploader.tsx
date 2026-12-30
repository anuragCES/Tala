import React, { useState, useRef } from 'react';

interface KnowledgeBaseUploaderProps {
  onUpload?: (file: File, content: ArrayBuffer | string) => void;
  style?: React.CSSProperties;
}

export function KnowledgeBaseUploader({ onUpload, style }: KnowledgeBaseUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/json') {
      await processFile(file);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processFile(file);
    }
  };

  const processFile = async (file: File) => {
    setUploading(true);
    try {
      const content = await file.text();
      if (onUpload) {
        onUpload(file, content);
      }
    } catch (error) {
      console.error('Failed to read file:', error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      style={{
        padding: '20px',
        border: `2px dashed ${isDragging ? '#4ecdc4' : '#ccc'}`,
        borderRadius: '8px',
        textAlign: 'center',
        background: isDragging ? '#f0fffe' : '#fafafa',
        cursor: 'pointer',
        ...style
      }}
      onClick={() => fileInputRef.current?.click()}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".json"
        onChange={handleFileSelect}
        style={{ display: 'none' }}
        disabled={uploading}
      />
      
      {uploading ? (
        <div style={{ color: '#666' }}>Uploading...</div>
      ) : (
        <div>
          <div style={{ fontSize: '24px', marginBottom: '8px' }}>📄</div>
          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            Upload Knowledge Base
          </div>
          <div style={{ fontSize: '12px', color: '#666' }}>
            Drag and drop a JSON file, or click to browse
          </div>
        </div>
      )}
    </div>
  );
}
