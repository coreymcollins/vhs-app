"use client";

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

            const targetWidth = completedCrop.width * scaleX;
            const targetHeight = completedCrop.height * scaleY;

            const maxWidth = 1200;
            let finalWidth = targetWidth;
            let finalHeight = targetHeight;

            if (targetWidth > maxWidth) {
                finalWidth = maxWidth;
                finalHeight = (targetHeight * maxWidth / targetWidth);
            }
    
            canvas.width = finalWidth;
            canvas.height = finalHeight;
    
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
    
            ctx.drawImage(
                image,
                completedCrop.x * scaleX,
                completedCrop.y * scaleY,
                targetWidth,
                targetHeight,
                0,
                0,
                finalWidth,
                finalHeight
            );

            const dataUrl = canvas.toDataURL('image/jpeg', 0.75);
            const response = await fetch(dataUrl);
            const arrayBuffer = await response.arrayBuffer();
            const sanitizedName = fileName.replace(/\.[^/.]+$/, "") + ".jpg";
            const file = new File([arrayBuffer], sanitizedName, { type: 'image/jpeg' });
            const previewUrl = URL.createObjectURL(file);

            onCropComplete(file, previewUrl);
            setIsProcessing(false);
        } catch(e) {
            console.error(e);
            setIsProcessing(false);
        }
    }

    return (
        <div className="crop-modal-outer">
            <div className="crop-modal-inner">
                <h3>Crop Cover</h3>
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
                        style={{ maxWidth: '100%', height: '100%', display: 'block' }} 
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