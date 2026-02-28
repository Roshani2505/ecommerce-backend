const pool = require("../config/db");

// =========================
// BADGE LOGIC (SAFE)
// =========================
const addBadges = (product) => {
  const badges = [];

  const createdDate = product.created_at
    ? new Date(product.created_at)
    : new Date();

  const now = new Date();
  const daysOld = (now - createdDate) / (1000 * 60 * 60 * 24);

  const rating = product.rating || 0;
  const stock = product.stock || 0;
  const price = product.price || 0;

  // 🆕 NEW ARRIVAL
  if (daysOld <= 30) {
    badges.push("New Arrival");
  }

  // 💰 ON SALE
  if (price < 500) {
    badges.push("On Sale");
  }

  // ⚠ LOW STOCK
  if (stock <= 3) {
    badges.push("Low Stock");
  }

  // 🏆 TOP RATED
  if (rating >= 4.5) {
    badges.push("Top Rated");
  }

  // 🔥 BEST SELLER
  if (rating >= 4 && stock < 10) {
    badges.push("Best Seller");
  }

  return {
    ...product,
    badges,
  };
};

// =========================
// ADD PRODUCT (VENDOR ONLY)
// =========================
exports.addProduct = async (req, res) => {
  try {
    const { name, description, price, image, category, stock } = req.body;

    const vendorId = req.user?.id;

    if (!vendorId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const newProduct = await pool.query(
      `INSERT INTO products 
      (name, description, price, image, category, stock, vendor_id) 
      VALUES ($1, $2, $3, $4, $5, $6, $7) 
      RETURNING *`,
      [
        name,
        description,
        price,
        image,
        category || null,
        stock || 10,
        vendorId,
      ]
    );

    res.status(201).json(newProduct.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// GET PRODUCTS (ADVANCED FILTER)
// =========================
exports.getProducts = async (req, res) => {
  try {
    const {
      search,
      minPrice,
      maxPrice,
      category,
      brand,
      size,
      vendorId,
      minRating,
      inStock,
      sort
    } = req.query;

    let query = "SELECT * FROM products WHERE 1=1";
    let values = [];
    let index = 1;

    if (search) {
      query += ` AND name ILIKE $${index}`;
      values.push(`%${search}%`);
      index++;
    }

    if (minPrice) {
      query += ` AND price >= $${index}`;
      values.push(minPrice);
      index++;
    }

    if (maxPrice) {
      query += ` AND price <= $${index}`;
      values.push(maxPrice);
      index++;
    }

    if (category) {
      query += ` AND category = $${index}`;
      values.push(category);
      index++;
    }

    if (brand) {
      query += ` AND brand = $${index}`;
      values.push(brand);
      index++;
    }

    if (size) {
      query += ` AND size = $${index}`;
      values.push(size);
      index++;
    }

    if (vendorId) {
      query += ` AND vendor_id = $${index}`;
      values.push(vendorId);
      index++;
    }

    if (minRating) {
      query += ` AND rating >= $${index}`;
      values.push(minRating);
      index++;
    }

    if (inStock === "true") {
      query += ` AND stock > 0`;
    }

    if (sort === "price_low") {
      query += ` ORDER BY price ASC`;
    } else if (sort === "price_high") {
      query += ` ORDER BY price DESC`;
    } else if (sort === "newest") {
      query += ` ORDER BY created_at DESC`;
    }

    const products = await pool.query(query, values);

    const productsWithBadges = products.rows.map(addBadges);

    res.json(productsWithBadges);

  } catch (err) {
    console.error("FILTER ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// GET SINGLE PRODUCT (DETAIL PAGE)
// =========================
exports.getProductById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `SELECT p.*, u.name AS vendor_name
       FROM products p
       LEFT JOIN usertable u ON p.vendor_id = u.id
       WHERE p.id = $1`,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    const product = result.rows[0];
    const rating = product.rating || 0;
    

    // 🔥 VENDOR BADGE
    let vendorBadge = "New Seller";

    if (product.rating >= 4.5) {
      vendorBadge = "Top Seller";
    } else if (product.rating >= 4) {
      vendorBadge = "Highly Rated";
    }

    // 🔥 LOW STOCK MESSAGE
    const lowStockMessage =
      product.stock <= 3 ? `Only ${product.stock} left!` : null;

    res.json({
      ...product,
      vendorBadge,
      lowStockMessage
    });

  } catch (err) {
    console.error("PRODUCT DETAIL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// DELETE PRODUCT
// =========================
exports.deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const product = await pool.query(
      "SELECT vendor_id FROM products WHERE id=$1",
      [id]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.rows[0].vendor_id !== userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    await pool.query("DELETE FROM products WHERE id=$1", [id]);

    res.json({ message: "Product deleted successfully" });

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// UPDATE PRODUCT
// =========================
exports.updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, image, category, stock } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    const product = await pool.query(
      "SELECT vendor_id FROM products WHERE id=$1",
      [id]
    );

    if (product.rows.length === 0) {
      return res.status(404).json({ message: "Product not found" });
    }

    if (product.rows[0].vendor_id !== userId) {
      return res.status(403).json({ message: "Not authorized" });
    }

    const updated = await pool.query(
      `UPDATE products 
       SET name=$1, description=$2, price=$3, image=$4, category=$5, stock=$6
       WHERE id=$7 RETURNING *`,
      [name, description, price, image, category, stock, id]
    );

    res.json(updated.rows[0]);

  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// GET UNIQUE CATEGORIES
// =========================
exports.getCategories = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT DISTINCT category FROM products WHERE category IS NOT NULL"
    );

    res.json(result.rows);

  } catch (err) {
    console.error("CATEGORY ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// FEATURED PRODUCTS
// =========================
exports.getFeaturedProducts = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM products ORDER BY created_at DESC LIMIT 8"
    );

    const data = result.rows.map(addBadges);

    res.json(data);

  } catch (err) {
    console.error("FEATURED ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// NEW ARRIVALS
// =========================
exports.getNewArrivals = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM products WHERE created_at >= NOW() - INTERVAL '7 days'"
    );

    const data = result.rows.map(addBadges);

    res.json(data);

  } catch (err) {
    console.error("NEW ARRIVAL ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// ON SALE
// =========================
exports.getOnSaleProducts = async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM products WHERE price < 500 ORDER BY price ASC"
    );

    const data = result.rows.map(addBadges);

    res.json(data);

  } catch (err) {
    console.error("SALE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// TOP VENDORS
// =========================
exports.getTopVendors = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT vendor_id, COUNT(*) AS total_products 
       FROM products 
       WHERE vendor_id IS NOT NULL 
       GROUP BY vendor_id 
       ORDER BY total_products DESC 
       LIMIT 5`
    );

    res.json(result.rows);

  } catch (err) {
    console.error("TOP VENDORS ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};

// =========================
// COMPARE PRODUCTS (2–3)
// =========================
exports.compareProducts = async (req, res) => {
  try {
    const { ids } = req.query;

    if (!ids) {
      return res.status(400).json({ message: "Product IDs required" });
    }

    const idArray = ids.split(",");

    if (idArray.length < 2 || idArray.length > 3) {
      return res.status(400).json({
        message: "You can compare only 2 to 3 products",
      });
    }

    const result = await pool.query(
      `SELECT 
        p.id,
        p.name,
        p.price,
        p.rating,
        p.stock,
        p.brand,
        p.material,
        u.name AS vendor_name
       FROM products p
       LEFT JOIN usertable u ON p.vendor_id = u.id
       WHERE p.id = ANY($1)`,
      [idArray]
    );

    res.json(result.rows);

  } catch (err) {
    console.error("COMPARE ERROR:", err);
    res.status(500).json({ message: "Server error" });
  }
};