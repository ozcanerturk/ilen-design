import { useEffect, useMemo, useRef, useState } from 'react';

type ObjectUrlRecord = {
  file: File;
  url: string;
};

const revokeObjectUrlRecords = (records: ObjectUrlRecord[]) => {
  records.forEach((record) => URL.revokeObjectURL(record.url));
};

const areStringListsEqual = (left: string[], right: string[]) =>
  left.length === right.length && left.every((value, index) => value === right[index]);

export const useObjectUrls = (files: File[]) => {
  const recordsRef = useRef<ObjectUrlRecord[]>([]);
  const [urls, setUrls] = useState<string[]>([]);

  useEffect(() => {
    const previousRecords = recordsRef.current;

    if (files.length === 0) {
      revokeObjectUrlRecords(previousRecords);
      recordsRef.current = [];
      setUrls((prev) => (prev.length === 0 ? prev : []));
      return;
    }

    const usedPreviousRecords = new Set<ObjectUrlRecord>();
    const nextRecords = files.map((file) => {
      const existingRecord = previousRecords.find((record) => (
        record.file === file && !usedPreviousRecords.has(record)
      ));

      if (existingRecord) {
        usedPreviousRecords.add(existingRecord);
        return existingRecord;
      }

      return { file, url: URL.createObjectURL(file) };
    });

    previousRecords
      .filter((record) => !nextRecords.includes(record))
      .forEach((record) => URL.revokeObjectURL(record.url));

    recordsRef.current = nextRecords;
    const nextUrls = nextRecords.map((record) => record.url);
    setUrls((prev) => (areStringListsEqual(prev, nextUrls) ? prev : nextUrls));
  }, [files]);

  useEffect(() => () => {
    revokeObjectUrlRecords(recordsRef.current);
    recordsRef.current = [];
  }, []);

  return urls;
};

export const useObjectUrl = (file: File | null) => {
  const files = useMemo(() => (file ? [file] : []), [file]);
  const urls = useObjectUrls(files);

  return urls[0] || '';
};
