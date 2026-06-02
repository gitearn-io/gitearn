import {
  Badge,
  Box,
  Input,
  InputGroup,
  InputLeftElement,
  Link,
  List,
  ListItem,
  Spinner,
  Text,
  VStack,
} from "@chakra-ui/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { Link as RouterLink } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { FaSearch } from "react-icons/fa"

import {
  type ItemPublic,
  ItemsService,
  type UserPublic,
  UsersService,
} from "../../client"

type SearchResult = {
  id: string
  type: "Item" | "User"
  title: string
  subtitle: string
  href: string
}

const normalize = (value: string | null | undefined) =>
  value?.toLowerCase().trim() ?? ""

const matchesQuery = (query: string, values: Array<string | null | undefined>) =>
  values.some((value) => normalize(value).includes(query))

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const queryClient = useQueryClient()
  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])
  const searchTerm = normalize(query)

  const { data: items, isLoading: isLoadingItems } = useQuery({
    queryKey: ["global-search", "items"],
    queryFn: () => ItemsService.readItems({ limit: 100 }),
    enabled: searchTerm.length > 1,
  })

  const { data: users, isLoading: isLoadingUsers } = useQuery({
    queryKey: ["global-search", "users"],
    queryFn: () => UsersService.readUsers({ limit: 100 }),
    enabled: searchTerm.length > 1 && currentUser?.is_superuser === true,
  })

  const results = useMemo<SearchResult[]>(() => {
    if (searchTerm.length < 2) return []

    const itemResults =
      items?.data
        .filter((item: ItemPublic) =>
          matchesQuery(searchTerm, [
            String(item.id),
            item.title,
            item.description,
          ]),
        )
        .map((item: ItemPublic) => ({
          id: `item-${item.id}`,
          type: "Item" as const,
          title: item.title,
          subtitle: item.description || `Item #${item.id}`,
          href: "/items",
        })) ?? []

    const userResults =
      users?.data
        .filter((user: UserPublic) =>
          matchesQuery(searchTerm, [
            String(user.id),
            user.full_name,
            user.email,
            user.is_superuser ? "superuser" : "user",
            user.is_active ? "active" : "inactive",
          ]),
        )
        .map((user: UserPublic) => ({
          id: `user-${user.id}`,
          type: "User" as const,
          title: user.full_name || user.email,
          subtitle: user.email,
          href: "/admin",
        })) ?? []

    return [...itemResults, ...userResults].slice(0, 8)
  }, [items?.data, searchTerm, users?.data])

  const isLoading = isLoadingItems || isLoadingUsers
  const showResults = searchTerm.length > 1

  return (
    <Box position="relative" w={{ base: "100%", md: "360px" }}>
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          <FaSearch color="gray" />
        </InputLeftElement>
        <Input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search users and items"
          fontSize={{ base: "sm", md: "inherit" }}
          borderRadius="8px"
        />
      </InputGroup>

      {showResults && (
        <Box
          position="absolute"
          zIndex={10}
          mt={2}
          w="full"
          bg="white"
          border="1px solid"
          borderColor="gray.200"
          borderRadius="md"
          boxShadow="lg"
          overflow="hidden"
        >
          {isLoading ? (
            <VStack py={4}>
              <Spinner size="sm" />
              <Text fontSize="sm" color="gray.500">
                Searching...
              </Text>
            </VStack>
          ) : results.length > 0 ? (
            <List>
              {results.map((result) => (
                <ListItem key={result.id}>
                  <Link
                    as={RouterLink}
                    to={result.href}
                    display="block"
                    px={4}
                    py={3}
                    _hover={{ bg: "gray.50", textDecoration: "none" }}
                    onClick={() => setQuery("")}
                  >
                    <Badge mr={2} colorScheme={result.type === "User" ? "blue" : "green"}>
                      {result.type}
                    </Badge>
                    <Text as="span" fontWeight="semibold">
                      {result.title}
                    </Text>
                    <Text fontSize="sm" color="gray.500" noOfLines={1}>
                      {result.subtitle}
                    </Text>
                  </Link>
                </ListItem>
              ))}
            </List>
          ) : (
            <Text px={4} py={3} fontSize="sm" color="gray.500">
              No results found.
            </Text>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
