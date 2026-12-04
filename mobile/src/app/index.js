import { useSession } from '../lib/session';
import Admin from '../screens/admin';
import Approver from '../screens/approver';
import Manager from '../screens/manager';
import Requester from '../screens/requester';
import Storekeeper from '../screens/storekeeper';

// The server enforces permissions; this only picks which screen to draw.
const screens = {
  requester: Requester,
  approver: Approver,
  storekeeper: Storekeeper,
  manager: Manager,
  admin: Admin,
};

export default function Home() {
  const { user } = useSession();
  const Component = user && screens[user.role];
  return Component ? <Component /> : null;
}
