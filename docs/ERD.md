# Database diagram

29 tables. Generated from the live database with `npm run erd`.

Every table also has `created_by`, `updated_by` (both FK to users), `created_at` and `updated_at`; they are left out to keep the diagram readable. `files.entity_id` points to a user or a car, depending on `files.entity`.

```mermaid
erDiagram
  bookings ||--o{ booking_extras : booking_id
  bookings ||--o{ booking_status_history : booking_id
  bookings ||--o{ payments : booking_id
  bookings ||--o| reviews : booking_id
  brands ||--o{ car_models : brand_id
  car_categories ||--o{ car_models : category_id
  car_models ||--o{ cars : model_id
  cars ||--o{ bookings : car_id
  cars ||--o{ car_features : car_id
  cars ||--o{ favorites : car_id
  cars ||--o{ maintenance_records : car_id
  extras ||--o{ booking_extras : extra_id
  features ||--o{ car_features : feature_id
  insurance_plans |o--o{ bookings : insurance_plan_id
  locations ||--o{ bookings : dropoff_location_id
  locations ||--o{ bookings : pickup_location_id
  locations ||--o{ cars : location_id
  permissions ||--o{ role_permissions : permission_id
  promotions |o--o{ bookings : promotion_id
  roles ||--o{ role_permissions : role_id
  roles ||--o{ user_roles : role_id
  users |o--o{ audit_logs : user_id
  users ||--o{ bookings : user_id
  users ||--o{ favorites : user_id
  users |o--o{ files : uploaded_by
  users ||--o{ messages : customer_id
  users ||--o{ messages : sender_id
  users ||--o{ notifications : user_id
  users ||--o{ refresh_tokens : user_id
  users ||--o{ user_roles : user_id
  audit_logs {
    int4 id PK
    int4 user_id FK
    varchar action
    varchar entity
    varchar entity_id
    jsonb old_value
    jsonb new_value
    varchar ip_address
  }
  booking_extras {
    int4 id PK
    int4 booking_id FK
    int4 extra_id FK
    int2 quantity
    numeric price_per_day
  }
  booking_status_history {
    int4 id PK
    int4 booking_id FK
    varchar old_status
    varchar new_status
    text note
  }
  bookings {
    int4 id PK
    int4 user_id FK
    int4 car_id FK
    int4 pickup_location_id FK
    int4 dropoff_location_id FK
    int4 insurance_plan_id FK
    int4 promotion_id FK
    date start_date
    date end_date
    varchar status
    numeric daily_rate
    numeric insurance_rate
    numeric discount_percent
    text notes
  }
  brands {
    int4 id PK
    varchar name UK
    varchar country
  }
  car_categories {
    int4 id PK
    varchar name UK
    text description
  }
  car_features {
    int4 id PK
    int4 car_id FK
    int4 feature_id FK
  }
  car_models {
    int4 id PK
    int4 brand_id FK
    int4 category_id FK
    varchar name
    int2 seats
    int2 doors
  }
  cars {
    int4 id PK
    int4 model_id FK
    int4 location_id FK
    varchar plate_number UK
    varchar vin UK
    int2 year
    varchar color
    int4 mileage
    varchar transmission
    varchar fuel_type
    numeric daily_rate
    varchar status
    bool is_featured
    text description
  }
  cms_contents {
    int4 id PK
    varchar key UK
    jsonb value
  }
  extras {
    int4 id PK
    varchar name UK
    text description
    numeric price_per_day
  }
  favorites {
    int4 id PK
    int4 user_id FK
    int4 car_id FK
  }
  features {
    int4 id PK
    varchar name UK
  }
  files {
    int4 id PK
    varchar entity
    int4 entity_id
    varchar filename
    varchar file_path UK
    int4 file_size
    int4 uploaded_by FK
  }
  insurance_plans {
    int4 id PK
    varchar name UK
    text description
    numeric price_per_day
  }
  locations {
    int4 id PK
    varchar name UK
    varchar city
    varchar address
    varchar phone
  }
  maintenance_records {
    int4 id PK
    int4 car_id FK
    varchar type
    text description
    numeric cost
    date scheduled_date
    varchar status
  }
  messages {
    int4 id PK
    int4 customer_id FK
    int4 sender_id FK
    text body
    timestamptz read_at
  }
  notifications {
    int4 id PK
    int4 user_id FK
    varchar type
    varchar title
    text message
    bool is_read
  }
  payments {
    int4 id PK
    int4 booking_id FK
    numeric amount
    varchar method
    varchar status
    varchar reference
  }
  permissions {
    int4 id PK
    varchar name UK
    text description
  }
  promotions {
    int4 id PK
    varchar code UK
    text description
    numeric discount_percent
    date valid_from
    date valid_to
    bool is_active
  }
  refresh_tokens {
    int4 id PK
    int4 user_id FK
    bpchar token_hash UK
    timestamptz expires_at
    timestamptz revoked_at
  }
  reviews {
    int4 id PK
    int4 booking_id FK, UK
    int2 rating
    text comment
    bool is_approved
  }
  role_permissions {
    int4 id PK
    int4 role_id FK
    int4 permission_id FK
  }
  roles {
    int4 id PK
    varchar name UK
    text description
  }
  settings {
    int4 id PK
    varchar key UK
    text value
    text description
  }
  user_roles {
    int4 id PK
    int4 user_id FK
    int4 role_id FK
    timestamptz assigned_at
  }
  users {
    int4 id PK
    varchar first_name
    varchar last_name
    varchar email
    varchar password_hash
    varchar phone
    bool is_active
  }
```
