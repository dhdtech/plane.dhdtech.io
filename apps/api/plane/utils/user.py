# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.


def serialize_user_lite(user):
    """Return the shared user-lite payload used by nested user serializers."""
    return {
        "id": user.id,
        "first_name": user.first_name,
        "last_name": user.last_name,
        "avatar": user.avatar,
        "avatar_url": user.avatar_url,
        "is_bot": user.is_bot,
        "display_name": user.display_name,
    }
