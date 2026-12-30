INSERT INTO orders (id, platform, status)
VALUES
    (1001, 'Shopify', 'Pending'),
    (1002, 'Amazon', 'Completed'),
    (1003, 'Etsy', 'Pending'),
    (1004, 'Shopify', 'Pending')
ON CONFLICT (id) DO NOTHING;
