-- The page language an event was sent in ('zh-Hant' or 'en'), so /stats can split players by language. Events from
-- before this column have none (NULL): they all came from the Chinese page, and the dashboard counts them as Chinese.
-- Safe to apply before the Worker that writes it is deployed: the column is nullable and the old Worker ignores it.
ALTER TABLE events ADD COLUMN lang TEXT;
