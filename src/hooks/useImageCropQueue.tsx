import React, { useCallback, useMemo, useRef, useState } from 'react';
import ImageCropModal from '../components/admin/ImageCropModal';

type UseImageCropQueueArgs = {
  /** Kilitli en/boy orani (genislik / yukseklik). Orn. 5/6, 1/1, 16/9, 4/3, 4/5. */
  aspectRatio: number;
  targetLongEdge?: number;
  minOutputLongEdge?: number;
  /** Kuyruktaki tum dosyalar kirpilip onaylaninca cagrilir. Iptal'de cagrilmaz. */
  onComplete: (croppedFiles: File[]) => void;
  /** Crop modali basligi (alan adina gore ozellestirilebilir). */
  title?: string;
};

type UseImageCropQueueResult = {
  /** File input onChange'inden cagrilir; gorselleri kuyruga alir ve modali acar. */
  enqueueFiles: (files: FileList | File[] | null) => void;
  /** Aktif crop modali (bos kuyrukta null). Form icinde render edilir. */
  modal: React.ReactElement | null;
  isCropping: boolean;
};

const IMAGE_TYPE_PREFIX = 'image/';

const toImageFileArray = (files: FileList | File[] | null): File[] => {
  if (!files) return [];
  const list = Array.from(files);
  return list.filter((file) => file.type.startsWith(IMAGE_TYPE_PREFIX));
};

export const useImageCropQueue = ({
  aspectRatio,
  targetLongEdge,
  minOutputLongEdge,
  onComplete,
  title,
}: UseImageCropQueueArgs): UseImageCropQueueResult => {
  const [queue, setQueue] = useState<File[]>([]);
  const [index, setIndex] = useState(0);
  const resultsRef = useRef<File[]>([]);

  const reset = useCallback(() => {
    setQueue([]);
    setIndex(0);
    resultsRef.current = [];
  }, []);

  const enqueueFiles = useCallback((files: FileList | File[] | null) => {
    const images = toImageFileArray(files);
    if (images.length === 0) return;
    resultsRef.current = [];
    setIndex(0);
    setQueue(images);
  }, []);

  const handleConfirm = useCallback(
    (croppedFile: File) => {
      resultsRef.current = [...resultsRef.current, croppedFile];
      const nextIndex = index + 1;
      if (nextIndex < queue.length) {
        setIndex(nextIndex);
        return;
      }
      const results = resultsRef.current;
      reset();
      onComplete(results);
    },
    [index, queue.length, onComplete, reset]
  );

  // Iptal: TUM partiyi iptal eder (onComplete cagrilmaz) - yanlis dosya seciminde
  // en az sasirtan davranis.
  const handleCancel = useCallback(() => {
    reset();
  }, [reset]);

  const currentFile = queue[index] ?? null;
  const progressLabel = queue.length > 1 ? `${index + 1} / ${queue.length}` : undefined;

  const modal = useMemo(() => {
    if (!currentFile) return null;
    return (
      <ImageCropModal
        // key: yeni dosyaya gecince modal state'i (zoom/pan) sifirlanir.
        key={index}
        file={currentFile}
        aspectRatio={aspectRatio}
        open
        targetLongEdge={targetLongEdge}
        minOutputLongEdge={minOutputLongEdge}
        title={title}
        progressLabel={progressLabel}
        onConfirm={handleConfirm}
        onCancel={handleCancel}
      />
    );
  }, [
    currentFile,
    index,
    aspectRatio,
    targetLongEdge,
    minOutputLongEdge,
    title,
    progressLabel,
    handleConfirm,
    handleCancel,
  ]);

  return {
    enqueueFiles,
    modal,
    isCropping: currentFile !== null,
  };
};
