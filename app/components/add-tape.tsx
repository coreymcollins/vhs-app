'use client'

import { useRef, useState } from 'react';
import { createEntry } from '@/app/actions';
import { ImageUpload } from './forms/image-upload';
import { TapeForm } from './forms/tape-form';

const initialState = {
    message: 'Title, Description, and Year are required.',
};

export function AddForm() {
    const [state, setState] = useState(initialState);
    const { selectedImages, handleImageCropped, imagePreviewUrls, clearImages, ocrText, ocrLoading, extractTextFromBackCover, rawBackCoverFile, saveRawBackCover } = ImageUpload();
    const formRef = useRef<HTMLFormElement>(null);
    
    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        const formData = new FormData(event.currentTarget);

        if(selectedImages['coverfront']) {
            formData.set('coverfront', selectedImages['coverfront']);
        }

        if(selectedImages['coverback']) {
            formData.set('coverback', selectedImages['coverback']);
        }

        try {
            await createEntry(initialState, formData);
            setState({message: `Added "${formData.get( 'title' )}" successfully.`})

            if ( formRef.current ) {
                formRef.current.reset()
            }

            clearImages()
        } catch ( error ) {
            setState({message: `Failed to add "${formData.get( 'title' )}"`})
        }
    };

    const defaultValues = {
        tape_id: '',
        barcode: '',
        title: '',
        description: '',
        year: '',
        cover_front_url: '',
        cover_back_url: '',
        genres: [],
        date_added: '',
        distributor: null as number | null,
        distributor_name: '',
        date_updated: '',
    }

    return (
        <TapeForm
            handleSubmit={handleSubmit}
            selectedImages={selectedImages}
            imagePreviewUrls={imagePreviewUrls}
            handleImageCropped={handleImageCropped}
            stateMessage={state.message}
            defaultValues={defaultValues}
            context='add'
            submitText='Add Tape'
            formRef={formRef}
            ocrText={ocrText}
            ocrLoading={ocrLoading}
            extractTextFromBackCover={extractTextFromBackCover}
            rawBackCoverFile={rawBackCoverFile}
            saveRawBackCoverFile={saveRawBackCover}
        />
    );
}
