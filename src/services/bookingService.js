export function createBookingService(repository) {
  return {
    listLabs: () => repository.listLabs(),
    listBookings: (userId) => repository.listBookings(userId),
    async createBooking({ userId, labId, title, startsAt, endsAt }) {
      if (!title?.trim()) throw Object.assign(new Error('Title is required'), { status: 400 });
      if (!labId) throw Object.assign(new Error('Lab is required'), { status: 400 });

      const start = new Date(startsAt);
      const end = new Date(endsAt);
      if (Number.isNaN(start.valueOf()) || Number.isNaN(end.valueOf())) {
        throw Object.assign(new Error('Start and end time are required'), { status: 400 });
      }
      if (end <= start) {
        throw Object.assign(new Error('End time must be after start time'), { status: 400 });
      }

      const overlapCount = await repository.countOverlappingBookings({
        labId,
        startsAt: start,
        endsAt: end,
      });
      if (overlapCount > 0) {
        throw Object.assign(new Error('This lab is already booked for that time'), { status: 409 });
      }

      return repository.createBooking({
        userId,
        labId,
        title: title.trim(),
        startsAt: start,
        endsAt: end,
      });
    },
    async deleteBooking({ userId, bookingId }) {
      const booking = await repository.findBooking(bookingId);
      if (!booking) throw Object.assign(new Error('Booking not found'), { status: 404 });
      if (booking.user_id !== userId) {
        throw Object.assign(new Error('You can only delete your own booking'), { status: 403 });
      }
      await repository.deleteBooking(bookingId);
    },
  };
}
