import { Flex, Spinner } from "@chakra-ui/react"
import { Outlet, createFileRoute, redirect } from "@tanstack/react-router"

import GlobalSearch from "../components/Common/GlobalSearch"
import Sidebar from "../components/Common/Sidebar"
import UserMenu from "../components/Common/UserMenu"
import useAuth, { isLoggedIn } from "../hooks/useAuth"

export const Route = createFileRoute("/_layout")({
  component: Layout,
  beforeLoad: async () => {
    if (!isLoggedIn()) {
      throw redirect({
        to: "/login",
      })
    }
  },
})

function Layout() {
  const { isLoading } = useAuth()

  return (
    <Flex maxW="large" minH="100vh" position="relative">
      <Sidebar />
      {isLoading ? (
        <Flex justify="center" align="center" height="100vh" width="full">
          <Spinner size="xl" color="ui.main" />
        </Flex>
      ) : (
        <Flex direction="column" flex="1" minW={0}>
          <Flex
            as="header"
            align="center"
            justify="space-between"
            gap={4}
            px={{ base: 4, md: 8 }}
            pl={{ base: 16, md: 8 }}
            pt={4}
          >
            <GlobalSearch />
            <UserMenu />
          </Flex>
          <Outlet />
        </Flex>
      )}
    </Flex>
  )
}
