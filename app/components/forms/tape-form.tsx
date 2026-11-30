import { ChangeEvent, FormEvent, useState, useEffect } from 'react';
import FetchGenres from '../fetch-genres';
import { format } from 'date-fns';
import Image from 'next/image'
import SearchableSelect from '../distributor-input';
import { getDistributorNameById } from '@/app/queries/getDistributorNameById';
import { CropModal } from '@/app/components/crop-modal';

interface TapeFormProps {
    handleSubmit: (event: FormEvent<HTMLFormElement>) => Promise<void>;
    selectedImages: {[key: string]: File | null};
    imagePreviewUrls: {[key:string]: string | null};
    handleImageCropped: (field: string, file: File, previewUrl: string) => void;
    stateMessage: string;
    submitText: string;
    context: string;
    formRef: React.RefObject<HTMLFormElement>;
    ocrText: string;
    ocrLoading: boolean;
    extractTextFromBackCover: (file: File) => Promise<void>;
    rawBackCoverFile: File | null;
    saveRawBackCoverFile: (file: File) => void;
    defaultValues: {
        tape_id: string;
        barcode: string;
        title: string;
        description: string;
        year: number | string;
        cover_front_url: string;
        cover_back_url: string;
        genres: string[];
        distributor: number | null;
        distributor_name: string;
        date_added: string;
        date_updated: string;
    }
}

const getCurrentDate = (): string => {
    const currentDate = new Date();
    return format( currentDate, 'yyyy-MM-dd' )
}

export function TapeForm({ handleSubmit, selectedImages, imagePreviewUrls, handleImageCropped, stateMessage, submitText, context, formRef, defaultValues, ocrText, ocrLoading, extractTextFromBackCover, rawBackCoverFile, saveRawBackCoverFile }: TapeFormProps) {
    const { genres } = FetchGenres();
    const currentDate = getCurrentDate();
    const [distributorName, setDistributorName] = useState<string | null>(null);
    const [selectedDistributor, setSelectedDistributor] = useState({
        distributor_id: defaultValues?.distributor || null,
        distributor_name: distributorName || 'Loading...'
    });
    const [description, setDescription] = useState(defaultValues.description || '');
    const [cropTarget, setCropTarget] = useState<{ field: string; src: string; name: string; file: File; } | null>(null);
    const [ocrCropTarget, setOcrCropTarget] = useState<{ src: string; name: string; file: File } | null>(null);

    const onFileInputChange = (e: ChangeEvent<HTMLInputElement>, fieldName: string) => {
        if(e.target.files && e.target.files.length > 0) {
            const file = e.target.files[0];
            const reader = new FileReader();

            if (fieldName === 'coverback') {
                saveRawBackCoverFile(file);
            }

            reader.addEventListener('load', () => {
                setCropTarget({
                    field: fieldName,
                    src: reader.result as string,
                    name: file.name,
                    file: file
                });
            });
            reader.readAsDataURL(file);
        }
    };

    const launchOcrCropper = () => {
        if (!rawBackCoverFile) {
            return;
        }

        const reader = new FileReader();

        reader.addEventListener('load', () => {
            setOcrCropTarget({
                src: reader.result as string,
                name: rawBackCoverFile.name,
                file: rawBackCoverFile
            });
        });

        reader.readAsDataURL(rawBackCoverFile);
    }

    useEffect(() => {
        setDescription(defaultValues.description || '');
    }, [defaultValues.description]);

    useEffect(() => {
        if(ocrText) {
            setDescription((prevText) => {
                return prevText ? `${prevText}\n\n${ocrText}` : ocrText;
            });
        }
    }, [ocrText]);

    useEffect(() => {
        if("add" === context && Object.keys(selectedImages).length === 0) {
            setDescription('');
        }
    }, [selectedImages, context]);

    useEffect(() => {
        const fetchDistributorName = async () => {
            if ( defaultValues.distributor ) {
                const name = await getDistributorNameById( defaultValues.distributor )
                setDistributorName( name )
            } else {
                setDistributorName( null )
            }
        }

        fetchDistributorName()
    }, [defaultValues.distributor])

    useEffect(() => {
        setSelectedDistributor({
            distributor_id: defaultValues.distributor || null,
            distributor_name: distributorName || '',
        });
    }, [distributorName, defaultValues.distributor])

    return (
        <>
            <form onSubmit={handleSubmit} className="add-form add-form-tape form" ref={formRef}>
                { defaultValues.tape_id && (
                    <div className="form-row readonly screen-reader-only">
                        <label htmlFor="barcode">ID</label>
                        <input type="text" id="tape_id" name="tape_id" className="input-tape_id" maxLength={30} readOnly defaultValue={defaultValues.tape_id} />
                    </div>
                )}
                <div className="form-row">
                    <label htmlFor="barcode">Barcode</label>
                    <input type="number" pattern="[0-9]*" inputMode="numeric" id="barcode" name="barcode" className="input-barcode" maxLength={30} defaultValue={defaultValues.barcode} />
                </div>
                
                <div className="form-row">
                    <label htmlFor="title">Title</label>
                    <input type="text" id="title" name="title" className="input-title" required defaultValue={defaultValues.title} />
                </div>

                <div className="form-row">
                    <label htmlFor="form-covers">Covers</label>
                    <div className="form-covers form-columns">
                        <div className="image-container form-column">
                            <label htmlFor="coverfront" className="heading-cover">Front Cover</label>
                            <input type="file" id="coverfront" name="coverfront" accept="image/*" className="input-cover" onChange={(e) => onFileInputChange(e, 'coverfront')} />
                            { imagePreviewUrls['coverfront'] && (
                                <>
                                    <Image
                                        src={imagePreviewUrls['coverfront']!}
                                        alt="front cover"
                                        sizes="(min-width: 1024px) 768px, 180px"
                                        quality={90}
                                        priority={true}
                                        style={{
                                            height: 'auto'
                                        }}
                                        width={178}
                                        height={267}
                                        className="image-upload-preview"
                                    />
                                </>
                            )}
                            { ! imagePreviewUrls['coverfront'] && defaultValues.cover_front_url ? (
                                <>
                                    <Image
                                        src={defaultValues.cover_front_url}
                                        alt={`${defaultValues.title} front cover`}
                                        sizes="(min-width: 1024px) 768px, 180px"
                                        quality={90}
                                        priority={true}
                                        style={{
                                            height: 'auto'
                                        }}
                                        width={178}
                                        height={267}
                                        className="image-upload-preview"
                                    />
                                    <input type="hidden" name="existing_coverfront" value={defaultValues.cover_front_url} />
                                </>
                            ) : null }
                        </div>
                        
                        <div className="image-container form-column">
                            <label htmlFor="coverback" className="heading-cover">
                                Back Cover
                            </label>
                            <input type="file" id="coverback" name="coverback" accept="image/*" className="input-cover" onChange={(e) => onFileInputChange(e, 'coverback')} />
                            { imagePreviewUrls['coverback'] && (
                                <>
                                    <Image
                                        src={imagePreviewUrls['coverback']!}
                                        alt="back cover"
                                        sizes="(min-width: 1024px) 768px, 180px"
                                        quality={90}
                                        priority={true}
                                        style={{
                                            height: 'auto'
                                        }}
                                        width={178}
                                        height={267}
                                        className="image-upload-preview"
                                    />
                                </>
                            )}
                            { ! imagePreviewUrls['coverback'] && defaultValues.cover_back_url ? (
                                <>
                                    <Image
                                        src={defaultValues.cover_back_url}
                                        alt={`${defaultValues.title} back cover`}
                                        sizes="(min-width: 1024px) 768px, 180px"
                                        quality={90}
                                        priority={true}
                                        style={{
                                            height: 'auto'
                                        }}
                                        width={178}
                                        height={267}
                                        className="image-upload-preview"
                                    />
                                    <input type="hidden" name="existing_coverback" value={defaultValues.cover_back_url} />
                                </>
                            ) : null }
                        </div>
                    </div>
                </div>
                
                <div className="form-row">
                    <label htmlFor="description">Description</label>
                    <div className="form-column">
                        <textarea
                            id="description"
                            name="description"
                            className="input-description"
                            rows={10}
                            required
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={ocrLoading ? "Grabbing text from back cover..." : "Enter description."}
                        />
                        { rawBackCoverFile && (
                            <button
                                type="button"
                                className="button button-ocr"
                                onClick={launchOcrCropper}
                                disabled={ocrLoading}
                            >
                                {ocrLoading ? "Extracting text from back cover..." : "Select crop area to grab text from back cover"}
                            </button>
                        )}
                    </div>
                </div>
                
                <div className="form-row">
                    <label htmlFor="Genres">Genres</label>
                    <div className="genres-checkboxes">
                        {genres.map(( genre, index ) => {
                            const isChecked = defaultValues.genres.includes( genre )
                            return (
                                <label key={index} className="checkbox-label">
                                    <input
                                        type="checkbox"
                                        name="genres"
                                        className="checkbox-genre"
                                        value={genre}
                                        defaultChecked={isChecked}
                                    />
                                    {genre}
                                </label>
                            )
                        })}
                    </div>
                </div>

                <div className="form-row">
                    <label htmlFor="Distributor">Distributor</label>
                    <div className="distributors-checkboxes">
                        <SearchableSelect
                            initialValue={selectedDistributor}
                            onChange={( selected ) => {
                                setSelectedDistributor(
                                    selected || {
                                        distributor_id: null,
                                        distributor_name: '',
                                    }
                                )
                            }}
                        />

                        <input
                            type="text"
                            id="distributor-name"
                            name="distributor_name"
                            className="input-title"
                            defaultValue={selectedDistributor.distributor_name}
                            readOnly
                            hidden
                        />
                    </div>
                </div>
                
                <div className="form-row">
                    <label htmlFor="year">VHS Release Year</label>
                    <input type="number" id="year" name="year" className="input-year" required defaultValue={defaultValues.year} />
                </div>

                { 'add' === context ? (
                    <>
                        <div className="form-row">
                            <label htmlFor="date-added">Date Added</label>
                            <input type="text" id="date-added" name="date_added" required defaultValue={currentDate} />
                        </div>

                        <div className="form-row">
                            <span className="label">Add To Collection</span>
                            <label htmlFor="add-to-library" className="checkbox-label">
                                <input type="checkbox" id="add-to-library" name="add_to_library" value="true" /> Automatically add tape to your collection
                            </label>
                        </div>
                    </>
                ) : (
                    <div className="form-row">
                        <label htmlFor="date-updated">Date Updated</label>
                        <input type="text" id="date-updated" name="date_updated" required readOnly value={currentDate} />
                    </div>
                )}
                
                <div className="form-row form-row-single">
                    <button className="button" type="submit">{submitText}</button>
                </div>

                <div className="form-row form-row-single">
                    <p aria-live="polite" role="status" className="form-message">
                        {stateMessage}
                    </p>
                </div>
            </form>
            {cropTarget && (
                <CropModal 
                    imageSrc={cropTarget.src}
                    fileName={cropTarget.name}
                    originalFile={cropTarget.file}
                    onClose={() => setCropTarget(null)}
                    onCropComplete={(croppedFile, previewUrl) => {
                        handleImageCropped(cropTarget?.field, croppedFile, previewUrl);
                        setCropTarget(null);
                    }}
                />
            )}

            {ocrCropTarget && (
                <CropModal 
                    imageSrc={ocrCropTarget.src}
                    fileName={ocrCropTarget.name}
                    originalFile={ocrCropTarget.file}
                    onClose={() => setOcrCropTarget(null)}
                    onCropComplete={async (croppedTextFile) => {
                        setOcrCropTarget(null);
                        await extractTextFromBackCover(croppedTextFile);
                    }}
                />
            )}
        </>
    )
}