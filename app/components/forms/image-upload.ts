import { ChangeEvent, useEffect, useState } from 'react';
import { createWorker } from 'tesseract.js';

interface SelectedImages {
    [key: string]: File | null;
}

interface ImagePreviews {
    [key: string]: string | null;
}

export function ImageUpload() {
    const [selectedImages, setSelectedImages] = useState<SelectedImages>({})
    const [imagePreviewUrls, setImagePreviewUrls] = useState<ImagePreviews>({})
    const [ocrText, setOcrText] = useState<string>('')
    const [ocrLoading, setOcrLoading] = useState<boolean>(false)
    const [rawBackCoverFile, setRawBackCoverFile] = useState<File | null>(null)

    const handleImageCropped = async (name: string, file: File, previewUrl: string) => {
        if(!file || !name) {
            return;
        }
    
        if (imagePreviewUrls[name]) {
            URL.revokeObjectURL(imagePreviewUrls[name]!);
        }

        setSelectedImages(( prev ) => ({
            ...prev,
            [name]: file,
        }));

        setImagePreviewUrls(( prev ) => ({
            ...prev,
            [name]: previewUrl,
        }));
    }

    const saveRawBackCover = (file: File) => {
        setRawBackCoverFile(file);
    }

    const extractTextFromBackCover = async (croppedTextFile: File) => {
        setOcrLoading(true);
        setOcrText('');

        try {
            const worker = await createWorker('eng');
            const { data } = await worker.recognize(croppedTextFile);
            setOcrText(data.text);
            await worker.terminate();
        } catch (error) {
            console.error('OCR Error:', error);
            setOcrText('Failed to extract text.');
        } finally {
            setOcrLoading(false);
        }
    }

    const clearImages = () => {
        Object.values(imagePreviewUrls).forEach((url) => {
            if (url) URL.revokeObjectURL(url);
        });

        setSelectedImages({});
        setImagePreviewUrls({});
        setOcrText('');
        setRawBackCoverFile(null);
    };

    useEffect(() => {
        return () => {
            Object.values( imagePreviewUrls ).forEach(( url ) => {
                if ( url ) {
                    URL.revokeObjectURL( url );
                }
            });
        }
    }, [imagePreviewUrls])

    return { selectedImages, imagePreviewUrls, handleImageCropped, clearImages, ocrText, ocrLoading, extractTextFromBackCover, rawBackCoverFile, saveRawBackCover }
}
