import {
  Badge,
  Box,
  Button,
  Flex,
  Icon,
  Input,
  InputGroup,
  InputLeftElement,
  LinkBox,
  LinkOverlay,
  Spinner,
  Stack,
  Text,
  useDisclosure,
} from "@chakra-ui/react"
import { useQuery } from "@tanstack/react-query"
import { Link } from "@tanstack/react-router"
import { useState } from "react"
import { FaPlus, FaSearch } from "react-icons/fa"

import { SearchService } from "../../client"
import AddUser from "../Admin/AddUser"
import AddItem from "../Items/AddItem"

interface NavbarProps {
  type: string
}

const Navbar = ({ type }: NavbarProps) => {
  const addUserModal = useDisclosure()
  const addItemModal = useDisclosure()
  const [searchTerm, setSearchTerm] = useState("")
  const query = searchTerm.trim()
  const showResults = query.length >= 2
  const searchResults = useQuery({
    queryKey: ["global-search", query],
    queryFn: () => SearchService.search({ q: query }),
    enabled: showResults,
  })

  return (
    <>
      <Flex
        py={8}
        gap={4}
        align="flex-start"
        direction={{ base: "column", md: "row" }}
      >
        <Box position="relative" w={{ base: "100%", md: "360px" }}>
          <InputGroup>
            <InputLeftElement pointerEvents="none">
              <Icon as={FaSearch} color="ui.dim" />
            </InputLeftElement>
            <Input
              type="search"
              placeholder="Search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              fontSize={{ base: "sm", md: "inherit" }}
              borderRadius="8px"
            />
          </InputGroup>
          {showResults && (
            <Box
              position="absolute"
              top="48px"
              zIndex="dropdown"
              w="100%"
              bg="ui.light"
              borderWidth="1px"
              borderColor="gray.200"
              borderRadius="8px"
              boxShadow="lg"
              overflow="hidden"
            >
              {searchResults.isLoading ? (
                <Flex align="center" gap={2} px={4} py={3}>
                  <Spinner size="sm" color="ui.main" />
                  <Text fontSize="sm" color="ui.dim">
                    Searching
                  </Text>
                </Flex>
              ) : (
                <Stack spacing={0}>
                  {searchResults.data?.data.length ? (
                    searchResults.data.data.map((result) => (
                      <LinkBox
                        key={`${result.type}-${result.id}`}
                        px={4}
                        py={3}
                        _hover={{ bg: "ui.secondary" }}
                      >
                        <Flex justify="space-between" gap={3}>
                          <Box minW={0}>
                            <LinkOverlay
                              as={Link}
                              to={result.type === "user" ? "/admin" : "/items"}
                              onClick={() => setSearchTerm("")}
                            >
                              <Text fontWeight="medium" noOfLines={1}>
                                {result.title}
                              </Text>
                            </LinkOverlay>
                            {result.description && (
                              <Text fontSize="sm" color="ui.dim" noOfLines={1}>
                                {result.description}
                              </Text>
                            )}
                          </Box>
                          <Badge alignSelf="flex-start" colorScheme="teal">
                            {result.type}
                          </Badge>
                        </Flex>
                      </LinkBox>
                    ))
                  ) : (
                    <Text px={4} py={3} fontSize="sm" color="ui.dim">
                      No results
                    </Text>
                  )}
                </Stack>
              )}
            </Box>
          )}
        </Box>
        <Button
          variant="primary"
          gap={1}
          fontSize={{ base: "sm", md: "inherit" }}
          onClick={type === "User" ? addUserModal.onOpen : addItemModal.onOpen}
        >
          <Icon as={FaPlus} /> Add {type}
        </Button>
        <AddUser isOpen={addUserModal.isOpen} onClose={addUserModal.onClose} />
        <AddItem isOpen={addItemModal.isOpen} onClose={addItemModal.onClose} />
      </Flex>
    </>
  )
}

export default Navbar
