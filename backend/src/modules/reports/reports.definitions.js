/**
 * What a report may contain. The user picks keys; the SQL always comes from this file,
 * so a custom report can never inject SQL.
 */
const CAR_JOINS = `JOIN cars c ON c.id = b.car_id JOIN car_models m ON m.id = c.model_id
  JOIN brands br ON br.id = m.brand_id JOIN car_categories cat ON cat.id = m.category_id`;

export const SOURCES = {
  bookings: {
    label: 'Bookings',
    from: `booking_details b ${CAR_JOINS} JOIN locations l ON l.id = b.pickup_location_id JOIN users u ON u.id = b.user_id`,
    date: 'b.start_date',
    status: { sql: 'b.status', values: ['pending', 'confirmed', 'active', 'completed', 'cancelled'] },
    dimensions: {
      day: ['Day', "to_char(b.start_date, 'YYYY-MM-DD')"], week: ['Week', `to_char(b.start_date, 'IYYY-"W"IW')`], month: ['Month', "to_char(b.start_date, 'YYYY-MM')"],
      status: ['Status', 'b.status'], brand: ['Brand', 'br.name'], category: ['Category', 'cat.name'], location: ['Location', 'l.name'],
      car: ['Car', "br.name || ' ' || m.name || ' (' || c.plate_number || ')'"], customer: ['Customer', "u.first_name || ' ' || u.last_name || ' <' || u.email || '>'"],
    },
    metrics: {
      count: ['Bookings', 'count(*)'], days: ['Rental days', 'sum(b.days)'], value: ['Total value', 'sum(b.total)'],
      average: ['Average value', 'round(avg(b.total), 2)'], paid: ['Paid', 'sum(b.paid)'], unpaid: ['Unpaid', 'sum(b.total - b.paid)'],
    },
  },
  payments: {
    label: 'Payments',
    from: `payments p JOIN bookings b ON b.id = p.booking_id ${CAR_JOINS}`,
    date: 'p.created_at::date',
    status: { sql: 'p.status', values: ['completed', 'refunded'] },
    dimensions: {
      day: ['Day', "to_char(p.created_at, 'YYYY-MM-DD')"], week: ['Week', `to_char(p.created_at, 'IYYY-"W"IW')`], month: ['Month', "to_char(p.created_at, 'YYYY-MM')"],
      method: ['Method', 'p.method'], status: ['Status', 'p.status'], brand: ['Brand', 'br.name'], category: ['Category', 'cat.name'],
    },
    metrics: {
      count: ['Payments', 'count(*)'], received: ['Received', "COALESCE(sum(p.amount) FILTER (WHERE p.status = 'completed'), 0)"],
      refunded: ['Refunded', "COALESCE(sum(p.amount) FILTER (WHERE p.status = 'refunded'), 0)"], average: ['Average', 'round(avg(p.amount), 2)'],
    },
  },
  maintenance: {
    label: 'Maintenance',
    from: `maintenance_records b ${CAR_JOINS}`,
    date: 'b.scheduled_date',
    status: { sql: 'b.status', values: ['scheduled', 'in_progress', 'completed'] },
    dimensions: {
      month: ['Month', "to_char(b.scheduled_date, 'YYYY-MM')"], type: ['Type', 'b.type'], status: ['Status', 'b.status'], brand: ['Brand', 'br.name'],
      car: ['Car', "br.name || ' ' || m.name || ' (' || c.plate_number || ')'"],
    },
    metrics: { count: ['Records', 'count(*)'], cost: ['Total cost', 'sum(b.cost)'], average: ['Average cost', 'round(avg(b.cost), 2)'] },
  },
};
