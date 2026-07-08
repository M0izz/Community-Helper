export const MOCK_ISSUES = [
  {
    id: "mock-1",
    title: "Large Pothole on Main St",
    category: "Pothole",
    severity: 4,
    isCritical: false,
    description: "Deep pothole causing cars to swerve. Needs urgent repair.",
    imageUrl: "https://images.unsplash.com/photo-1515162305285-0293e4767cc2?auto=format&fit=crop&w=400&q=80",
    location: { lat: 37.7749, lng: -122.4194 },
    status: "reported",
    createdAt: { toDate: () => new Date() },
    upvotes: 12
  },
  {
    id: "mock-2",
    title: "Broken Streetlight near Library",
    category: "Streetlight",
    severity: 2,
    isCritical: false,
    description: "The streetlight has been flicking and finally went dark. Poor visibility at night.",
    imageUrl: "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?auto=format&fit=crop&w=400&q=80",
    location: { lat: 37.7833, lng: -122.4167 },
    status: "in_progress",
    createdAt: { toDate: () => new Date(Date.now() - 86400000) },
    upvotes: 5
  },
  {
    id: "mock-3",
    title: "Illegal Waste Dumping",
    category: "Waste",
    severity: 5,
    isCritical: true,
    description: "Several bags of trash and old furniture dumped near the park entrance.",
    imageUrl: "https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?auto=format&fit=crop&w=400&q=80",
    location: { lat: 37.7794, lng: -122.4284 },
    status: "reported",
    createdAt: { toDate: () => new Date(Date.now() - 172800000) },
    upvotes: 24
  }
];
