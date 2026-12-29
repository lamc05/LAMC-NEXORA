import { describe, expect, it } from 'vitest';
import {
  canManageContent,
  canManageMembers,
  canRemoveMember,
  canViewProject,
  isAdmin,
  isUserRole,
} from '@/lib/permissions';

const admin = { id: 'admin-1', role: 'admin' };
const member = { id: 'user-1', role: 'member' };
const guest = { id: 'user-2', role: null };

describe('permissions model', () => {
  it('lets owners manage their own content', () => {
    expect(canManageContent(member, 'user-1')).toBe(true);
  });

  it('does not let members manage other people content', () => {
    expect(canManageContent(member, 'user-9')).toBe(false);
  });

  it('lets admins moderate any content', () => {
    expect(canManageContent(admin, 'user-9')).toBe(true);
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(member)).toBe(false);
  });

  it('handles missing actors and owners safely', () => {
    expect(canManageContent(null, 'user-1')).toBe(false);
    expect(canManageContent(member, null)).toBe(false);
    expect(canManageContent(undefined, undefined)).toBe(false);
  });

  it('only lets owners and admins add members', () => {
    expect(canManageMembers(member, 'user-1')).toBe(true);
    expect(canManageMembers(guest, 'user-1')).toBe(false);
    expect(canManageMembers(admin, 'user-1')).toBe(true);
  });

  it('lets members leave and owners remove, but never the owner themselves', () => {
    expect(canRemoveMember(guest, 'user-1', 'user-2')).toBe(true);
    expect(canRemoveMember(member, 'user-1', 'user-2')).toBe(true);
    expect(canRemoveMember(guest, 'user-1', 'user-3')).toBe(false);
    expect(canRemoveMember(admin, 'user-1', 'user-3')).toBe(true);
  });

  it('shows public projects to everyone and private projects to owners and members', () => {
    const publicProject = { visibility: 'public', owner_id: 'user-1' };
    const privateProject = { visibility: 'private', owner_id: 'user-1' };
    expect(canViewProject('user-2', publicProject)).toBe(true);
    expect(canViewProject('user-2', privateProject)).toBe(false);
    expect(canViewProject('user-2', privateProject, ['user-2'])).toBe(true);
    expect(canViewProject('user-1', privateProject)).toBe(true);
    expect(canViewProject(null, privateProject)).toBe(false);
  });

  it('recognises valid user roles', () => {
    expect(isUserRole('admin')).toBe(true);
    expect(isUserRole('creator')).toBe(true);
    expect(isUserRole('superuser')).toBe(false);
    expect(isUserRole(null)).toBe(false);
  });
});
