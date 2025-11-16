# Documentation Index

Welcome to The Python City documentation! This directory contains all project documentation organized by topic.

## 📚 Documentation Files

### Getting Started
- **[README.md](../README.md)** - Main project README with installation and quick start guide

### Setup & Configuration
- **[database-setup.md](./database-setup.md)** - Complete database schema and setup instructions
  - Database schema overview
  - Table definitions
  - Indexes and performance optimization
  - Row Level Security (RLS) configuration

### Development
- **[architecture.md](./architecture.md)** - System architecture and design decisions
  - Physical vs virtual components
  - Technology stack
  - Game flow and state management
- **[direction-summary.md](./direction-summary.md)** - Project vision and direction
  - Hybrid physical/virtual design philosophy
  - Key features and improvements

### Testing
- **[testing.md](./testing.md)** - Testing guide for mobile devices and multi-device scenarios
  - Local network testing
  - Mobile device setup
  - Multi-device testing
  - Troubleshooting

### Scripts & Tools
- **[../scripts/README.md](../scripts/README.md)** - QR code generation guide
  - How to generate QR codes
  - Output formats
  - Usage examples

## 🗂️ Project Structure

```
ThePythonCity/
├── README.md              # Main project README
├── docs/                  # Documentation (this directory)
│   ├── README.md          # This file
│   ├── architecture.md
│   ├── database-setup.md
│   ├── direction-summary.md
│   └── testing.md
├── supabase/
│   ├── schema.sql         # Complete database schema
│   └── migrations/         # Individual migration files
├── scripts/
│   ├── README.md          # QR code generation guide
│   └── generate-qr-images.js
└── ...
```

## 🚀 Quick Links

- **New to the project?** Start with the main [README.md](../README.md)
- **Setting up the database?** See [database-setup.md](./database-setup.md)
- **Understanding the architecture?** Read [architecture.md](./architecture.md)
- **Testing on mobile?** Check [testing.md](./testing.md)
- **Generating QR codes?** See [scripts/README.md](../scripts/README.md)

## 📝 Contributing

When adding new documentation:
1. Place it in the appropriate directory
2. Update this index
3. Follow the existing documentation style
4. Include code examples where helpful

## 🔍 Finding Information

- **Installation & Setup**: Main [README.md](../README.md) and [database-setup.md](./database-setup.md)
- **How it works**: [architecture.md](./architecture.md)
- **Testing**: [testing.md](./testing.md)
- **Database**: [database-setup.md](./database-setup.md) and [supabase/schema.sql](../supabase/schema.sql)
- **QR Codes**: [scripts/README.md](../scripts/README.md)

