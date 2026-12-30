-- 994 inexpensive synthetic packages plus six live fixtures and one deprecated row.
INSERT INTO artifacts
  (id, kind, display_name, summary, source, source_origin, payload, keywords,
   categories, readme_markdown, published_at, updated_at, indexed_at)
WITH RECURSIVE sequence_numbers(n) AS (
  SELECT 1 UNION ALL SELECT n + 1 FROM sequence_numbers WHERE n < 994
)
SELECT CONCAT('load-', n), 'bundle', CONCAT('Load fixture ', n), 'Offline test fixture',
       JSON_OBJECT('origin', 'npm', 'packageName', CONCAT('load-', n), 'latestVersion', '1.0.0'),
       'npm', JSON_OBJECT('kind', 'bundle', 'requiresBuild', FALSE), JSON_ARRAY(), JSON_ARRAY('dev'),
       REPEAT('Fixture text. ', 256), 1700000000000, 1700000000000 + n, 1700000000000
FROM sequence_numbers;

INSERT INTO artifact_categories SELECT id, 'dev' FROM artifacts WHERE id LIKE 'load-%';
INSERT INTO artifact_search_documents (artifact_id, locale, display_name, summary, keywords, topics, summary_hash)
SELECT id, 'und', lower(display_name), lower(summary), '', '', 'seed' FROM artifacts WHERE id LIKE 'load-%';

INSERT INTO catalog_facet_counts (dimension, facet_id, count, refreshed_at)
SELECT 'kind', kind, count(*), 1700000000000 FROM artifacts WHERE deprecated=0 GROUP BY kind
UNION ALL
SELECT 'category', category_id, count(*), 1700000000000 FROM artifact_categories
JOIN artifacts ON artifact_id=id WHERE deprecated=0 GROUP BY category_id
UNION ALL
SELECT 'meta', 'live', count(*), 1700000000000 FROM artifacts WHERE deprecated=0;
