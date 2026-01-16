# Fixed: setSellerUser Error

## Problem:
The `setSellerUser` function was being called but the `sellerUser` state variable had been removed.

## Solution:
1. ✅ Removed the entire `useEffect` that was trying to set `sellerUser` state
2. ✅ Removed unused `sellerProfileImage` and `sellerUsername` useMemos
3. ✅ Updated `sellerProfile` useMemo to compute all data directly from feud object

## What Changed:

### Before:
- Had separate state for `sellerUser`
- Had a `useEffect` to populate `sellerUser` from feud data
- Had intermediate `sellerProfileImage` and `sellerUsername` computations
- sellerProfile depended on these intermediate values

### After:
- No `sellerUser` state needed
- No `useEffect` for seller data
- `sellerProfile` computed directly from feud in one useMemo
- Cleaner, more efficient code

## sellerProfile Now Contains:
- `avatar`: Seller's profile picture URL
- `name`: Seller's username
- `username`: Formatted with @ symbol
- `id`: Seller's user ID

This matches what the template components expect!

## Result:
✅ Error fixed
✅ Code is cleaner and more efficient
✅ No unnecessary state or effects
✅ All data computed from feud object directly
