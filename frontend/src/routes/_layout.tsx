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
    <Flex maxW="large" h="auto" position="relative">
      <Sidebar />
      {isLoading ? (
        <Flex justify="center" align="center" height="100vh" width="full">
          <Spinner size="xl" color="ui.main" />
        </Flex>
      ) : (
        <>
          <Flex
            position="absolute"
            top={4}
            left={{ base: 16, md: "auto" }}
            right={{ base: 4, md: 20 }}
            zIndex={10}
            maxW={{ base: "calc(100% - 80px)", md: "360px" }}
            w="full"
          >
            <GlobalSearch />
          </Flex>
          <Outlet />
        </>
      )}
      <UserMenu />
    </Flex>
  )
}
