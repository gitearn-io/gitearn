import {
  Badge,
  Box,
  Container,
  Flex,
  Heading,
  SkeletonText,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react"
import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { Suspense } from "react"
import { type UserPublic, UsersService } from "../../client"
import ActionsMenu from "../../components/Common/ActionsMenu"
import Navbar from "../../components/Common/Navbar"

export const Route = createFileRoute("/_layout/admin")({
  validateSearch: (search: Record<string, unknown>) => ({
    search: typeof search.search === "string" ? search.search : "",
  }),
  component: Admin,
})

const matchesUserSearch = (user: UserPublic, query: string) => {
  const normalizedQuery = query.trim().toLowerCase()

  if (!normalizedQuery) {
    return true
  }

  const role = user.is_superuser ? "superuser" : "user"
  const status = user.is_active ? "active" : "inactive"

  return [user.id, user.full_name, user.email, role, status]
    .map((value) => String(value ?? "").toLowerCase())
    .some((value) => value.includes(normalizedQuery))
}

const MembersTableBody = ({ search }: { search: string }) => {
  const queryClient = useQueryClient()
  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])

  const { data: users } = useSuspenseQuery({
    queryKey: ["users"],
    queryFn: () => UsersService.readUsers({}),
  })

  const filteredUsers = users.data.filter((user) =>
    matchesUserSearch(user, search),
  )

  return (
    <Tbody>
      {filteredUsers.length > 0 ? (
        filteredUsers.map((user) => (
          <Tr key={user.id}>
            <Td color={!user.full_name ? "ui.dim" : "inherit"}>
              {user.full_name || "N/A"}
              {currentUser?.id === user.id && (
                <Badge ml="1" colorScheme="teal">
                  You
                </Badge>
              )}
            </Td>
            <Td>{user.email}</Td>
            <Td>{user.is_superuser ? "Superuser" : "User"}</Td>
            <Td>
              <Flex gap={2}>
                <Box
                  w="2"
                  h="2"
                  borderRadius="50%"
                  bg={user.is_active ? "ui.success" : "ui.danger"}
                  alignSelf="center"
                />
                {user.is_active ? "Active" : "Inactive"}
              </Flex>
            </Td>
            <Td>
              <ActionsMenu
                type="User"
                value={user}
                disabled={currentUser?.id === user.id ? true : false}
              />
            </Td>
          </Tr>
        ))
      ) : (
        <Tr>
          <Td colSpan={5} color="ui.dim">
            No users match your search.
          </Td>
        </Tr>
      )}
    </Tbody>
  )
}

const MembersBodySkeleton = () => {
  return (
    <Tbody>
      <Tr>
        {new Array(5).fill(null).map((_, index) => (
          <Td key={index}>
            <SkeletonText noOfLines={1} paddingBlock="16px" />
          </Td>
        ))}
      </Tr>
    </Tbody>
  )
}

function Admin() {
  const { search } = Route.useSearch()
  const navigate = useNavigate()

  const handleSearchChange = (value: string) => {
    navigate({
      to: "/admin",
      search: { search: value },
      replace: true,
    })
  }

  return (
    <Container maxW="full">
      <Heading size="lg" textAlign={{ base: "center", md: "left" }} pt={12}>
        User Management
      </Heading>
      <Navbar
        type={"User"}
        searchValue={search}
        onSearchChange={handleSearchChange}
      />
      <TableContainer>
        <Table fontSize="md" size={{ base: "sm", md: "md" }}>
          <Thead>
            <Tr>
              <Th width="20%">Full name</Th>
              <Th width="50%">Email</Th>
              <Th width="10%">Role</Th>
              <Th width="10%">Status</Th>
              <Th width="10%">Actions</Th>
            </Tr>
          </Thead>
          <Suspense fallback={<MembersBodySkeleton />}>
            <MembersTableBody search={search} />
          </Suspense>
        </Table>
      </TableContainer>
    </Container>
  )
}
