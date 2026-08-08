import { useEffect, useRef, useState } from 'react';
import { PlusCircle, X } from 'lucide-react';
import {
  Stepper,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperNav,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from './ui/stepper';
import { ITEM_CATEGORIES } from '../constants/itemCategories';
import { ITEM_CONDITIONS } from '../constants/itemConditions';
import { SHIPS_FROM_COUNTRIES } from '../constants/shipsFromCountries';
import {
  createRequiredSpecifics,
  getRequiredSpecificMeta,
  REQUIRED_ITEM_SPECIFICS,
} from '../constants/requiredItemSpecifics';

const TEASER_STEPS = [
  { id: 1, label: 'Listing', description: 'Item details + media' },
  { id: 2, label: 'Game selection', description: 'Choose a game' },
  { id: 3, label: 'Schedule', description: 'Set timing' },
];

// First step of the create flow, surfaced on the marketplace so visitors can start a
// listing before they have an account. "Next" hands the draft off to the caller, which
// routes to signup and then on to the real create page.
export default function QuickCreateFeudTeaser({ onNext }) {
  const imageInputRef = useRef(null);
  const itemSpecificIdRef = useRef(REQUIRED_ITEM_SPECIFICS.length);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [itemSpecifics, setItemSpecifics] = useState(createRequiredSpecifics);
  const [imageFiles, setImageFiles] = useState([]);
  const [imagePreviews, setImagePreviews] = useState([]);

  useEffect(() => {
    const previews = imageFiles.map((file) => ({ file, url: URL.createObjectURL(file) }));
    setImagePreviews(previews);
    return () => {
      previews.forEach((preview) => URL.revokeObjectURL(preview.url));
    };
  }, [imageFiles]);

  const handleImageFiles = (event) => {
    const next = Array.from(event.target.files || []);
    setImageFiles((prev) => [...prev, ...next]);
    event.target.value = '';
  };

  const removeImage = (index) => {
    setImageFiles((prev) => prev.filter((_, idx) => idx !== index));
  };

  const updateItemSpecific = (index, field, value) => {
    setItemSpecifics((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const addItemSpecific = () => {
    const nextId = itemSpecificIdRef.current + 1;
    itemSpecificIdRef.current = nextId;
    setItemSpecifics((prev) => [...prev, { id: nextId, label: '', value: '' }]);
  };

  const removeItemSpecific = (index) => {
    setItemSpecifics((prev) => {
      const target = prev[index];
      if (!target) return prev;
      if (getRequiredSpecificMeta(target.label)) return prev;
      return prev.filter((_, idx) => idx !== index);
    });
  };

  const handleNext = (event) => {
    event.preventDefault();
    onNext?.({
      title,
      description,
      itemSpecifics: itemSpecifics
        // Drop optional rows the visitor added but never filled in.
        .filter((item) => getRequiredSpecificMeta(item.label) || item.label.trim() || item.value.trim())
        .map((item) => ({ id: item.id, label: item.label, value: item.value })),
      imageFiles,
    });
  };

  const renderStepper = (orientation) => (
    <Stepper orientation={orientation} value={1}>
      <StepperNav className={orientation === 'vertical' ? 'gap-7' : 'gap-0'}>
        {TEASER_STEPS.map((item, index) => (
          <StepperItem
            key={item.id}
            step={item.id}
            className={orientation === 'vertical' ? 'items-start' : undefined}
          >
            {/* Controlled at step 1 with no onValueChange, so the triggers are inert by design. */}
            <StepperTrigger
              tabIndex={-1}
              className={
                orientation === 'vertical'
                  ? 'cursor-default items-start gap-3'
                  : 'cursor-default flex-col items-center gap-1.5 px-2 py-1'
              }
            >
              <StepperIndicator className='bg-gray-100 text-gray-500 data-[state=active]:bg-neutral-900 data-[state=active]:text-white'>
                {item.id}
              </StepperIndicator>
              {orientation === 'vertical' ? (
                <div className='space-y-1 text-left'>
                  <StepperTitle className='text-gray-900 data-[state=inactive]:text-gray-700'>
                    {item.label}
                  </StepperTitle>
                  <StepperDescription className='text-gray-500'>{item.description}</StepperDescription>
                </div>
              ) : (
                <StepperTitle className='text-[11px] font-medium text-center leading-tight text-gray-900 data-[state=inactive]:text-gray-400'>
                  {item.label}
                </StepperTitle>
              )}
            </StepperTrigger>
            {index < TEASER_STEPS.length - 1 && (
              <StepperSeparator className={orientation === 'vertical' ? 'ml-[11px] bg-gray-200' : 'bg-gray-200'} />
            )}
          </StepperItem>
        ))}
      </StepperNav>
    </Stepper>
  );

  return (
    <section className='w-full border-b border-neutral-200 bg-white'>
      <div className='mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 lg:px-8'>
        {/* Horizontal stepper — mobile only */}
        <div className='mb-6 lg:hidden'>{renderStepper('horizontal')}</div>

        <div className='grid gap-10 lg:grid-cols-[260px_minmax(0,1fr)]'>
          {/* Vertical stepper — desktop only */}
          <div className='hidden lg:block'>{renderStepper('vertical')}</div>

          <div>
            <h2 className='mt-2 flex items-center gap-3 text-3xl font-bold text-orange-700'>
              <span>Create a</span>
              <img src='/feud-logo.png' alt='Feud' className='h-24 w-auto' />
            </h2>
            <p className='text-sm text-gray-600 mt-2'>
              Start right here — no account needed to fill this in.
            </p>

            <form onSubmit={handleNext} className='mt-6 space-y-6'>
              <div>
                <label className='block text-sm font-medium text-gray-700' htmlFor='quick-create-title'>
                  Item title
                </label>
                <input
                  id='quick-create-title'
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className='mt-1 w-full rounded-md border border-gray-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                  placeholder='PlayStation 5 bundle'
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700' htmlFor='quick-create-description'>
                  Item description
                </label>
                <textarea
                  id='quick-create-description'
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder='Describe condition, included items, and delivery details.'
                  className='mt-2 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                  rows={5}
                />
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700'>Item specifics</label>
                <p className='mt-2 text-xs text-gray-500'>
                  Required specifics: Category, Ships-from country, and Condition.
                </p>
                <div className='mt-3 space-y-3'>
                  {itemSpecifics.map((item, index) => {
                    const requiredMeta = getRequiredSpecificMeta(item.label);
                    const isRequired = Boolean(requiredMeta);
                    const options =
                      requiredMeta?.key === 'category'
                        ? ITEM_CATEGORIES
                        : requiredMeta?.key === 'ships_from_country'
                          ? SHIPS_FROM_COUNTRIES
                          : ITEM_CONDITIONS;
                    return (
                      <div key={item.id} className='grid gap-3 sm:grid-cols-[1fr_1fr_auto]'>
                        <input
                          value={isRequired ? requiredMeta.label : item.label}
                          onChange={(e) => updateItemSpecific(index, 'label', e.target.value)}
                          className={`w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 ${isRequired ? 'bg-gray-100 text-gray-600' : ''}`}
                          placeholder='Specific label'
                          readOnly={isRequired}
                          aria-label='Item specific label'
                        />
                        {isRequired ? (
                          <select
                            value={item.value}
                            onChange={(e) => updateItemSpecific(index, 'value', e.target.value)}
                            className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                            aria-label={requiredMeta.label}
                          >
                            <option value=''>{requiredMeta.valuePlaceholder}</option>
                            {options.map((optionValue) => (
                              <option key={optionValue} value={optionValue}>
                                {optionValue}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            value={item.value}
                            onChange={(e) => updateItemSpecific(index, 'value', e.target.value)}
                            className='w-full rounded-md border border-gray-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400'
                            placeholder='Specific value'
                            aria-label='Item specific value'
                          />
                        )}
                        <button
                          type='button'
                          onClick={() => removeItemSpecific(index)}
                          className='inline-flex h-10 w-10 items-center justify-center rounded-full text-gray-500 hover:bg-white disabled:opacity-40'
                          disabled={isRequired}
                          aria-label='Remove item specific'
                        >
                          <X className='h-4 w-4' />
                        </button>
                      </div>
                    );
                  })}
                </div>
                <button
                  type='button'
                  onClick={addItemSpecific}
                  className='mt-3 inline-flex h-10 w-10 items-center justify-center rounded-full text-orange-700 hover:bg-orange-50'
                  aria-label='Add another item specific'
                >
                  <PlusCircle className='h-5 w-5' />
                </button>
              </div>

              <div>
                <label className='block text-sm font-medium text-gray-700'>Item photos</label>
                <div className='mt-2 rounded-md border border-gray-300 px-3 py-6'>
                  <div className='flex flex-col items-center justify-center gap-3 text-center'>
                    <button
                      type='button'
                      onClick={() => imageInputRef.current?.click()}
                      className='inline-flex h-10 w-10 items-center justify-center rounded-full bg-orange-600 text-white shadow-sm hover:bg-orange-700'
                      aria-label='Add pictures'
                    >
                      <PlusCircle className='h-5 w-5' />
                    </button>
                    <p className='text-xs text-gray-500'>PNG, JPG, or GIF. At least one image is required.</p>
                  </div>
                  <input
                    ref={imageInputRef}
                    type='file'
                    accept='image/*'
                    multiple
                    onChange={handleImageFiles}
                    className='hidden'
                  />
                  {imagePreviews.length > 0 && (
                    <div className='mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3'>
                      {imagePreviews.map((preview, index) => (
                        <div key={preview.url} className='relative overflow-hidden rounded-lg border border-gray-200'>
                          <img src={preview.url} alt={preview.file.name} className='h-24 w-full object-cover' />
                          <button
                            type='button'
                            onClick={() => removeImage(index)}
                            className='absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/90 text-gray-600 shadow hover:bg-white'
                            aria-label={`Remove ${preview.file.name}`}
                          >
                            <X className='h-4 w-4' />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className='flex flex-wrap items-center justify-end gap-3'>
                <p className='mr-auto text-xs text-gray-500'>
                  We&apos;ll keep what you entered and pick up right here after you create your free account.
                </p>
                <button
                  type='submit'
                  className='inline-flex items-center rounded-lg bg-orange-600 px-5 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-700'
                >
                  Next
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}
