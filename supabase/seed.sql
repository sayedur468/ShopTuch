-- Categories only in batch 1. The 20 DEMO products come in batch 2.
insert into categories (name, slug, sort_order) values
 ('Men''s Fashion','mens-fashion',1),('Women''s Fashion','womens-fashion',2),
 ('Baby Fashion','baby-fashion',3),('Shoes','shoes',4),('Bags','bags',5),
 ('Accessories','accessories',6),('Beauty & Lifestyle','beauty-lifestyle',7)
on conflict (slug) do nothing;
