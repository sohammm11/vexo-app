import dotenv from 'dotenv';
import path from 'path';
import bcrypt from 'bcrypt';
import mongoose from 'mongoose';
import { connectDB } from '../src/lib/db';
import User from '../src/models/User';
import Listing from '../src/models/Listing';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const DEV_SELLER = {
  username: 'vexo_archive_dev',
  email: 'archive.dev@vexo.in',
  cluster: 'streetwear-core',
  matchScore: 94,
  bio: '[DEV FIXTURE] Curated archival streetwear & technical outerwear — Mumbai.',
  avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
};

const DEV_LISTINGS = [
  {
    title: '[DEV FIXTURE] Washed Boxy Heavyweight Hoodie',
    brand: 'Almost Gods',
    category: 'outerwear',
    cluster: 'streetwear-core',
    price: 4800,
    size: 'L',
    condition: 'Like New',
    description: '480 GSM sun-faded charcoal French terry with dropped shoulders.',
    imageUrl: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?w=800&q=80',
    tags: ['boxy', 'heavyweight', 'washed', 'hoodie'],
  },
  {
    title: '[DEV FIXTURE] Ripstop Parachute Cargo Trousers',
    brand: 'Bluorng',
    category: 'bottoms',
    cluster: 'streetwear-core',
    price: 3600,
    size: '32',
    condition: 'New with Tags',
    description: 'Articulated knee pleats with adjustable ankle toggles in olive drab.',
    imageUrl: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?w=800&q=80',
    tags: ['cargo', 'parachute', 'ripstop', 'baggy'],
  },
  {
    title: '[DEV FIXTURE] 3-Layer Seam-Sealed Shell Jacket',
    brand: 'Salomon / Archive',
    category: 'outerwear',
    cluster: 'gorpcore',
    price: 7200,
    size: 'M',
    condition: 'Good',
    description: 'Weatherproof technical shell with pit zips and storm hood.',
    imageUrl: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?w=800&q=80',
    tags: ['gorpcore', 'shell', 'waterproof', 'techwear'],
  },
  {
    title: '[DEV FIXTURE] Chrome Mesh Runner Sneakers',
    brand: 'ASICS Gel-Kayano 14',
    category: 'footwear',
    cluster: 'y2k-cyber',
    price: 8500,
    size: 'UK 9',
    condition: 'Like New',
    description: 'Metallic silver overlays with breathable open-cell white mesh.',
    imageUrl: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800&q=80',
    tags: ['y2k', 'mesh-runner', 'silver', 'sneakers'],
  },
  {
    title: '[DEV FIXTURE] Distressed Moto Leather Racing Jacket',
    brand: 'Thrifted / Seoul Import',
    category: 'outerwear',
    cluster: 'y2k-cyber',
    price: 5400,
    size: 'M',
    condition: 'Vintage',
    description: 'Cropped boxy fit with contrast piping and heavy YKK hardware.',
    imageUrl: 'https://images.unsplash.com/photo-1551028719-00167b16eac5?w=800&q=80',
    tags: ['moto', 'cropped', 'vintage', 'leather'],
  },
  {
    title: '[DEV FIXTURE] Raw Selvedge Wide-Leg Denim',
    brand: 'Korra',
    category: 'bottoms',
    cluster: 'minimal-archive',
    price: 4200,
    size: '30',
    condition: 'Like New',
    description: '14oz unwashed indigo Japanese selvedge denim, straight wide cut.',
    imageUrl: 'https://images.unsplash.com/photo-1541099649105-f69ad21f3246?w=800&q=80',
    tags: ['selvedge', 'raw-denim', 'wide-leg', 'minimal'],
  },
  {
    title: '[DEV FIXTURE] Asymmetric Ribbed Knit Tank',
    brand: 'Huemn',
    category: 'tops',
    cluster: 'opium-dark',
    price: 2400,
    size: 'S',
    condition: 'New with Tags',
    description: 'Deconstructed raw-hem cotton rib knit in jet black.',
    imageUrl: 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?w=800&q=80',
    tags: ['monochrome', 'knit', 'deconstructed', 'black'],
  },
  {
    title: '[DEV FIXTURE] Nylon Crossbody Sling Bag',
    brand: 'Jaywalking',
    category: 'accessories',
    cluster: 'streetwear-core',
    price: 2100,
    size: 'One Size',
    condition: 'Like New',
    description: 'Ballistic nylon utility sling with anodized aluminum carabiner.',
    imageUrl: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=800&q=80',
    tags: ['sling', 'nylon', 'utility', 'bag'],
  },
];

async function seed() {
  try {
    await connectDB();
    console.log('Connected to MongoDB.');

    // Clean only dev fixtures
    await Listing.deleteMany({ title: { $regex: /^\[DEV FIXTURE\]/ } });
    await User.deleteOne({ email: DEV_SELLER.email });

    const passwordHash = await bcrypt.hash('VexoDevPass123!', 12);
    const seller = await User.create({
      ...DEV_SELLER,
      passwordHash,
      savedListings: [],
    });

    const createdListings = [];
    for (const item of DEV_LISTINGS) {
      // Use .create() so Mongoose pre('save') hook calculates CPW
      const doc = await Listing.create({
        ...item,
        seller: seller._id,
        status: 'available',
      });
      createdListings.push(doc);
    }

    console.log(`Seeded seller: ${seller.username} (${seller._id})`);
    console.log(`Seeded ${createdListings.length} listings with computed CPW.`);
  } catch (error) {
    console.error('Seed failed:', error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seed();
