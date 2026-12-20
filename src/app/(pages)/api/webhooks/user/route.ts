import { Webhook } from 'svix'
import { headers } from 'next/headers'
import { WebhookEvent } from '@clerk/nextjs/server'
import prisma from "@/lib/prisma";

export async function POST(req: Request) {
  const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET

  if (!WEBHOOK_SECRET) {
    console.error('Missing WEBHOOK_SECRET in environment variables.');
    return new Response('Server misconfiguration', { status: 500 });
  }

  // Get the headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Missing svix headers', { status: 400 });
  }

  // Get the raw body string for Svix v2 signature verification
  const body = await req.text();

  // Create a new Svix instance with your secret.
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: WebhookEvent;
  try {
    wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    });
    evt = JSON.parse(body) as WebhookEvent;
  } catch (err) {
    console.error('Error verifying webhook:', err);
    return new Response('Webhook verification failed', { status: 400 });
  }

  // Get the ID and type
  const { id } = evt.data;
  const eventType = evt.type;
  console.log(`Received webhook event: ${eventType}`);

  if (eventType === "user.created") {
    try {
      console.log("Creating user with data:", evt.data);

      if (!evt.data.email_addresses || evt.data.email_addresses.length === 0) {
        console.error("Cannot create user: no email address provided.");
        return new Response('Error: email address is required', { status: 400 });
      }

      // Prevent duplicate users (idempotency)
      const existingUser = await prisma.user.findUnique({
        where: { clerkId: evt.data.id },
      });
      if (existingUser) {
        console.log("User already exists, skipping creation.");
        return new Response(JSON.stringify(existingUser), { status: 200 });
      }

      const user = await prisma.user.create({
        data: {
          clerkId: evt.data.id,
          email: evt.data.email_addresses[0].email_address,
          username:
            evt.data.username ??
            ((`${evt.data.first_name ?? ''} ${evt.data.last_name ?? ''}`).trim() || evt.data.id),
          profilePicture: evt.data.image_url,
          isActive: true,
        },
      });
      console.log("User created successfully:", user);
      return new Response(JSON.stringify(user), { status: 201 });
    } catch (error) {
      console.error("Error creating user:", error);
      return new Response("Error creating user", { status: 500 });
    }
  } else if (eventType === "user.updated") {
    try {
      console.log("Updating user with data:", evt.data);

      if (!evt.data.email_addresses || evt.data.email_addresses.length === 0) {
        console.error("Cannot update user: no email address provided.");
        return new Response('Error: email address is required', { status: 400 });
      }

      const user = await prisma.user.update({
        where: {
          clerkId: evt.data.id,
        },
        data: {
          email: evt.data.email_addresses[0].email_address,
          username:
            evt.data.username ??
            ((`${evt.data.first_name ?? ''} ${evt.data.last_name ?? ''}`).trim() || evt.data.id),
          profilePicture: evt.data.image_url,
        },
      });
      console.log("User updated successfully:", user);
      return new Response(JSON.stringify(user), { status: 200 });
    } catch (error) {
      console.error("Error updating user:", error);
      return new Response("Error updating user", { status: 500 });
    }
  } else if (eventType === "user.deleted") {
    try {
      console.log("Attempting to delete user with clerkId:", id);
      if (!id) {
        console.error("Cannot delete user: no id provided in webhook.");
        return new Response('Error: Missing user ID for deletion.', { status: 400 });
      }

      const existingUser = await prisma.user.findUnique({
        where: { clerkId: id },
      });

      if (existingUser) {
        const timestamp = Date.now();
        const user = await prisma.user.update({
          where: {
            clerkId: id,
          },
          data: {
            deletedAt: new Date(),
            isActive: false,
            email: `${existingUser.email}.deleted.${timestamp}`,
            username: `${existingUser.username}.deleted.${timestamp}`,
          },
        });
        console.log("User soft-deleted successfully:", user);
        return new Response(JSON.stringify(user), { status: 200 });
      } else {
        console.warn(`User with clerkId ${id} not found for deletion.`);
        return new Response("User not found", { status: 404 });
      }
    } catch (error) {
      console.error("Error deleting user:", error);
      return new Response("Error deleting user", { status: 500 });
    }
  }

  // For other events, just return 200
  return new Response('', {
    status: 200
  })

}
