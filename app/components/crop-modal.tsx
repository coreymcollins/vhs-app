"use-client";

import React, { useState, useRef } from 'react';
import ReactCrop, { type Crop, PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';

interface CropModalProps {
    imageSrc: string;
    fileName: string;
    originalFile: File;
    onClose: () => void;
    onCropComplete: (croppedFile: File, previewUrl: string) => void;
}

export function CropModal({ imageSrc, fileName, originalFile, onClose, onCropComplete}: CropModalProps) {
    const [crop, setCrop] = useState<Crop>();
    const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
    const imageRef = useRef<HTMLImageElement | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const handleSkipCrop = () => {
        const previewUrl = URL.createObjectURL(originalFile);
        onCropComplete(originalFile, previewUrl);
    }

    const handleSave = async () => {
        if(!completedCrop || !imageRef.current) {
            return;
        }

        setIsProcessing(true);

        try {
            const image = imageRef.current;
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
    
            if(!ctx) {
                throw new Error('No 2d context');
            }
    
            const scaleX = image.naturalWidth / image.width;
            const scaleY = image.naturalHeight / image.height;
    
            canvas.width = completedCrop.width * scaleX;
            canvas.height = completedCrop.height * scaleY;
    
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
    
            ctx.drawImage(
                image,
                completedCrop.x * scaleX,
                completedCrop.y * scaleY,
                completedCrop.width * scaleX,
                completedCrop.height * scaleY,
                0,
                0,
                canvas.width,
                canvas.height
            );
    
            canvas.toBlob((blob) => {
                if(blob) {
                    const file = new File([blob], fileName, { type: 'image/jpeg'});
                    const previewUrl = URL.createObjectURL(file);
                    onCropComplete(file, previewUrl);
                }
    
                setIsProcessing(false);
            }, 'image/jpeg', 0.95)
        } catch(e) {
            console.error(e);
            setIsProcessing(false);
        }
    }

    return (
        <div className="crop-modal-outer">
            <div className="crop-modal-inner">
                <h3 style={{ marginBottom: '15px', fontWeight: 'bold', fontSize: '1.25rem' }}>Crop Cover</h3>
                <div className="crop-modal-crop-container">
                <ReactCrop 
                    crop={crop} 
                    onChange={(c) => setCrop(c)} 
                    onComplete={(c) => setCompletedCrop(c)}
                >
                    <img 
                        ref={imageRef}
                        src={imageSrc} 
                        alt="crop image" 
                        style={{ maxWidth: '100%', height: '100%', display: 'block', margin: '0 auto' }} 
                    />
                </ReactCrop>
                </div>

                <div className="crop-modal-footer">
                    <button className="crop-modal-button crop-modal-button-secondary crop-modal-cancel" type="button" onClick={onClose}>Cancel</button>
                    <button className="crop-modal-button crop-modal-button-primary crop-modal-cancel" type="button" onClick={handleSkipCrop}>Skip Cropping</button>
                    <button 
                        className="crop-modal-button crop-modal-button-primary crop-modal-apply"
                        type="button" 
                        onClick={handleSave} 
                        disabled={isProcessing || !completedCrop?.width} 
                    >
                        {isProcessing ? "Cropping..." : "Crop"}
                    </button>
                </div>
            </div>
        </div>
    );
}