import type { ApplicationPaymentStatus, ApplicationStatus } from "@prisma/client";

export const conferenceWorkshops = [
  { slug: "research-paper-development", title: "Paper Development Workshop", time: "10:00 am–12:30 pm IST", faculty: "Prof. Kirankumar Momaya and Prof. Snehal Awate", description: "Finding the paper at the interface of strategy, competitiveness and entrepreneurship.", startsAt: "2027-01-30T10:00:00+05:30", endsAt: "2027-01-30T12:30:00+05:30", facultyLinks: [{ name: "Prof. K. S. Momaya", href: "https://www.som.iitb.ac.in/prof-kirankumar-momaya/" }, { name: "Prof. Snehal Awate", href: "https://www.som.iitb.ac.in/core-faculty/" }] },
  { slug: "teaching-entrepreneurship", title: "Teaching Entrepreneurship in the Age of AI", time: "2:00–4:30 pm IST", faculty: "Prof. Sankalp Pratap", description: "New methods for a new classroom.", startsAt: "2027-01-30T14:00:00+05:30", endsAt: "2027-01-30T16:30:00+05:30", facultyLinks: [{ name: "Prof. Sankalp Pratap", href: "https://www.dsse.iitb.ac.in/people/sankalp-pratap" }] },
] as const;

export function presenterFormat(status: ApplicationStatus) {
  if (status === "SHORTLISTED_PAPER") return "paper";
  if (status === "SHORTLISTED_POSTER") return "poster";
  return null;
}

export function participantNotice(status: ApplicationStatus, payment: ApplicationPaymentStatus) {
  if (status === "REJECTED") return "We couldn’t offer a presentation slot. You’re invited to join the conference and workshops as an attendee.";
  const format = presenterFormat(status);
  if (!format && status !== "ATTENDEE") return null;
  if (payment === "PAID" || payment === "WAIVED") return "Your conference place is confirmed. View your ticket, QR code and workshop RSVPs.";
  return format ? `Congratulations! Your submission was selected for a ${format} presentation. Confirm your plans and review your registration fee.` : "Confirm your conference plans and review your registration fee.";
}
