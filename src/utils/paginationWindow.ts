export type PageWindowDoc<T> = {
  id: string;
  data: () => T;
};

export const getFilteredPageWindow = <T, D extends PageWindowDoc<T>>(
  docs: D[],
  pageSize: number,
  predicate: (item: T, doc: D) => boolean
) => {
  const filteredDocs = docs.filter((doc) => predicate(doc.data(), doc));
  const pageDocs = filteredDocs.slice(0, pageSize);
  const lastReturnedDoc = pageDocs[pageDocs.length - 1] ?? null;
  const lastScannedDoc = docs[docs.length - 1] ?? null;

  return {
    pageDocs,
    lastDoc: lastReturnedDoc || lastScannedDoc,
    hasMoreFiltered: filteredDocs.length > pageSize,
  };
};
