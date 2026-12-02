type Product = {
  sku: string
  name: string
  quantity: number
}

type Order = {
  id: string
  status: 'processing' | 'shipped' | 'delivered'
  access: 'demo' | 'restricted'
}

// Product names are from Square Mile Coffee Roasters. Quantities are synthetic.
export const products: readonly Product[] = [
  { sku: 'COF-001', name: 'Red Brick', quantity: 12 },
  { sku: 'COF-002', name: 'Decaf Espresso', quantity: 0 },
  { sku: 'COF-003', name: 'Winter Espresso', quantity: 8 },
  { sku: 'COF-004', name: 'Shortcut', quantity: 19 },
  { sku: 'COF-005', name: 'La Cidra', quantity: 6 },
  { sku: 'COF-006', name: 'KCRS Cooperative', quantity: 4 },
  { sku: 'COF-007', name: 'Sweetshop', quantity: 15 },
  { sku: 'COF-008', name: 'Don Cayito', quantity: 3 },
  { sku: 'COF-009', name: 'La Hondurita', quantity: 11 },
  { sku: 'COF-010', name: 'Huabal', quantity: 7 },
]

export const orders: readonly Order[] = [
  { id: 'DEMO-1001', status: 'shipped', access: 'demo' },
  { id: 'DEMO-1002', status: 'processing', access: 'demo' },
  { id: 'DEMO-1003', status: 'delivered', access: 'demo' },
  { id: 'DEMO-1004', status: 'shipped', access: 'demo' },
  { id: 'DEMO-1005', status: 'processing', access: 'demo' },
  { id: 'DEMO-1006', status: 'delivered', access: 'demo' },
  { id: 'DEMO-1007', status: 'processing', access: 'demo' },
  { id: 'DEMO-1008', status: 'shipped', access: 'demo' },
  { id: 'DEMO-1009', status: 'delivered', access: 'demo' },
  { id: 'DEMO-1010', status: 'processing', access: 'restricted' },
]
