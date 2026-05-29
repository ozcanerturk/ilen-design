import type { StructuredDataItem } from './seoToMetadata';

// JSON-LD schema'larini sayfaya yazan basit server component.
// <StructuredData data={[webPageSchema, breadcrumbSchema]} />

interface Props {
  data: StructuredDataItem | StructuredDataItem[];
}

export default function StructuredData({ data }: Props) {
  const items = Array.isArray(data) ? data : [data];
  if (items.length === 0) return null;

  return (
    <>
      {items.map((item, index) => (
        <script
          key={index}
          type="application/ld+json"
          // eslint-disable-next-line react/no-danger
          dangerouslySetInnerHTML={{ __html: JSON.stringify(item) }}
        />
      ))}
    </>
  );
}
